'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Eye, Loader2, Trophy } from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';
import { useSoundEngine } from '@/hooks/useSoundEngine';

const btnPrimary = 'flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.97] text-white font-semibold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-indigo-600/20';
const btnAmber = 'flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 active:scale-[0.97] text-black font-bold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-amber-500/20';
const btnSuccess = 'flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] text-white font-semibold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-emerald-600/20';

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd']; const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

interface PrizeCardProps {
  eventId: string;
  prizeIndex: number;
  prizeLabel: string;
  isRevealed: boolean;
  ticketNumber?: number | null;
  winnerName?: string | null;
  scrambleStartedAt?: string | null;
  scrambleDurationSec?: number | null;
  scrambleActive: boolean;
  sessionPending: boolean;
  isActive: boolean;
  onRefresh: () => void;
}

export function PrizeCard({
  eventId,
  prizeIndex,
  prizeLabel,
  isRevealed,
  ticketNumber,
  winnerName,
  scrambleStartedAt,
  scrambleDurationSec,
  scrambleActive,
  sessionPending,
  isActive,
  onRefresh,
}: PrizeCardProps) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [scrambleSec, setScrambleSec] = useState(30);
  const [wheelSpeed, setWheelSpeed] = useState(4);
  const [soundVolume, setSoundVolume] = useState(80);
  const [confettiIntensity, setConfettiIntensity] = useState(3);
  const [now, setNow] = useState(Date.now());
  const { playTicketReveal, playWinnerBlast } = useSoundEngine();

  // Persist settings to localStorage
  useEffect(() => { localStorage.setItem('bys-wheel-speed', wheelSpeed.toString()); }, [wheelSpeed]);
  useEffect(() => { localStorage.setItem('bys-sound-volume', soundVolume.toString()); }, [soundVolume]);
  useEffect(() => { localStorage.setItem('bys-confetti-intensity', confettiIntensity.toString()); }, [confettiIntensity]);

  // Load previously saved settings on mount
  useEffect(() => {
    const s = localStorage.getItem('bys-wheel-speed');
    const v = localStorage.getItem('bys-sound-volume');
    const c = localStorage.getItem('bys-confetti-intensity');
    if (s) setWheelSpeed(parseFloat(s));
    if (v) setSoundVolume(parseInt(v));
    if (c) setConfettiIntensity(parseInt(c));
  }, []);

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);

  const scrambleRemaining = scrambleStartedAt && scrambleDurationSec
    ? Math.max(0, scrambleDurationSec - (now - new Date(scrambleStartedAt).getTime()) / 1000)
    : 0;

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  async function handleStartScramble() {
    await act('scramble', () => adminApi.startScramble(eventId, scrambleSec));
  }

  const handlePick = useCallback(async () => {
    const idempotencyKey = `${eventId}-${prizeIndex}-${scrambleStartedAt ?? 'no-session'}`;
    setBusy('pick'); setErr('');
    try {
      await adminApi.pickPrize(eventId, prizeIndex, idempotencyKey);
      onRefresh();
      return true;
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
      return false;
    } finally {
      setBusy('');
    }
  }, [eventId, prizeIndex, scrambleStartedAt, onRefresh]);

  // Keep a stable ref to handlePick so the auto-pick timer never captures a stale closure.
  const handlePickRef = useRef(handlePick);
  useEffect(() => { handlePickRef.current = handlePick; }, [handlePick]);

  const autoPickFiredRef = useRef<string>('');
  useEffect(() => {
    if (!sessionPending || !isActive || !scrambleStartedAt) return;
    const key = `${eventId}-${prizeIndex}-${scrambleStartedAt}`;
    if (autoPickFiredRef.current === key) return;
    let attempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const firePick = async () => {
      const succeeded = await handlePickRef.current();
      if (succeeded) {
        autoPickFiredRef.current = key;
      } else if (++attempts < 3) {
        retryTimer = setTimeout(firePick, 3000);
      }
    };
    const timeout = setTimeout(firePick, Math.max(0, scrambleRemaining * 1000));
    return () => {
      clearTimeout(timeout);
      if (retryTimer) clearTimeout(retryTimer);
    };
  // scrambleRemaining intentionally excluded — schedule once per scramble key.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionPending, isActive, scrambleStartedAt, eventId, prizeIndex]);

  async function handleReveal() {
    playTicketReveal();
    playWinnerBlast();
    await act('reveal', () => adminApi.revealPrize(eventId, prizeIndex));
  }

  const isPicked = !isRevealed && ticketNumber !== null && ticketNumber !== undefined;
  const canSpin = isActive && !isPicked && !isRevealed && !scrambleActive && !sessionPending;
  const canRetryPick = isActive && !isPicked && !isRevealed && !scrambleActive && sessionPending;
  const canReveal = isPicked && !isRevealed;

  return (
    <div className={`rounded-2xl border overflow-hidden transition-all ${
      isRevealed ? 'border-emerald-500/30 bg-emerald-500/5'
      : isPicked ? 'border-amber-500/30 bg-amber-500/5'
      : isActive ? 'border-indigo-500/30 bg-indigo-500/5'
      : 'border-gray-700 bg-gray-800/50'
    }`}>
      {/* Card Header */}
      <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          isRevealed ? 'bg-emerald-500/20 border border-emerald-500/30'
          : isPicked ? 'bg-amber-500/20 border border-amber-500/30'
          : isActive ? 'bg-indigo-500/20 border border-indigo-500/30'
          : 'bg-gray-700 border border-gray-600'
        }`}>
          {isRevealed ? <Trophy className="w-4 h-4 text-emerald-400" /> :
           isPicked ? <Eye className="w-4 h-4 text-amber-400" /> :
           isActive ? <Play className="w-4 h-4 text-indigo-400" /> :
           prizeIndex === 0 ? <Trophy className="w-4 h-4 text-gray-400" /> :
           prizeIndex === 1 ? <Trophy className="w-4 h-4 text-gray-400" /> :
           <Trophy className="w-4 h-4 text-gray-400" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-sm truncate">{prizeLabel}</p>
          <p className="text-gray-500 text-xs mt-0.5">
            {isRevealed ? 'Winner Revealed' :
             isPicked ? 'Ticket Selected' :
             isActive ? 'Now Drawing' :
             'Waiting'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isRevealed && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              ✅ Revealed
            </span>
          )}
          {isPicked && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
              🎯 Selected
            </span>
          )}
          {isActive && !isPicked && !isRevealed && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 animate-pulse">
              🎲 Active
            </span>
          )}
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 space-y-4">
        {/* Status Display */}
        {isRevealed && winnerName && ticketNumber && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-emerald-400 text-sm font-semibold">Winner</p>
              <p className="text-white font-bold text-sm">{winnerName}</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-emerald-400 text-sm font-semibold">Ticket</p>
              <p className="text-white font-black font-mono text-lg">#{String(ticketNumber).padStart(4, '0')}</p>
            </div>
          </div>
        )}

        {isPicked && ticketNumber && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-amber-400 text-sm font-semibold">Selected Ticket</p>
              <p className="text-white font-black font-mono text-lg">#{String(ticketNumber).padStart(4, '0')}</p>
            </div>
            <p className="text-amber-400/70 text-xs text-center">Ready to reveal winner</p>
          </div>
        )}

        {/* Controls */}
        {canSpin && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {[10, 20, 30, 60].map((s) => (
                <button key={s} onClick={() => setScrambleSec(s)}
                  className={`py-2 rounded-lg text-sm font-bold border transition-all active:scale-95 touch-manipulation ${
                    scrambleSec === s ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-400'
                  }`}>{s}s</button>
              ))}
            </div>
            
            <button onClick={handleStartScramble} disabled={!!busy || scrambleActive}
              className={`w-full ${btnPrimary} py-3`}>
              {busy === 'scramble' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {scrambleActive
                ? `🎡 Spinning… ${scrambleRemaining.toFixed(1)}s`
                : `🎡 Spin Wheel — ${ordinal(prizeIndex + 1)} Prize`}
            </button>
          </div>
        )}

        {scrambleActive && isActive && (
          <p className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3 py-2 text-center text-xs text-indigo-200">
            Session locked · winner selection starts when the countdown ends.
          </p>
        )}

        {canRetryPick && (
          <div className="space-y-2">
            <p className="text-center text-xs text-amber-200">This session is already locked. Retrying cannot reshuffle the result.</p>
            <button onClick={() => void handlePick()} disabled={!!busy} className={`w-full ${btnAmber} py-3`}>
              {busy === 'pick' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Retry locked winner selection
            </button>
          </div>
        )}

        {canReveal && (
          <button onClick={handleReveal} disabled={!!busy}
            className={`w-full ${btnAmber} py-3`}>
            {busy === 'reveal' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
            👁️ REVEAL WINNER
          </button>
        )}

        {err && <p role="alert" className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{err}</p>}
      </div>
    </div>
  );
}
