'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, Plus, X, Trash2,
  FlaskConical, ExternalLink, Eye, Volume2, VolumeX,
  ChevronDown, ChevronUp, Beaker, Clock,
  RotateCcw, Megaphone,
} from 'lucide-react';
import Link from 'next/link';
import {
  adminApi,
  type AdminDrawEvent, type AdminDrawSnapshot,
  type AdminWitness, type AdminWinnerClaim,
} from '@/lib/auth/admin-api';
import { authApi } from '@/lib/auth/api';
import { isSoundEnabled, setSoundEnabled, useSoundEngine } from '@/hooks/useSoundEngine';

// ── Publish Winner Story Button ───────────────────────────────────────────────
function PublishWinnerStoryButton({
  event, prizes, picks,
}: {
  event: AdminDrawEvent;
  prizes: Array<{ label: string }>;
  picks: Array<{ prizeIndex: number; winnerName?: string | null; ticketNumber?: number | null }>;
}) {
  const [busy, setBusy]       = useState(false);
  const [done, setDone]       = useState(false);
  const [err, setErr]         = useState('');
  const [showForm, setShowForm] = useState(false);
  const grandPick = picks[picks.length - 1];
  const [form, setForm] = useState({
    winnerName: grandPick?.winnerName ?? '',
    carName: event.raffle?.title ?? '',
    raffleTitle: event.raffle?.title ?? '',
    quote: '',
    imageUrl: '',
    drawnAt: new Date().toISOString().slice(0, 10),
  });

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await adminApi.publishWinnerStory(form);
      setDone(true);
      setShowForm(false);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : 'Failed to publish');
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-emerald-400 text-sm font-semibold">
        <CheckCircle2 className="w-4 h-4" /> Winner story published! Visible on /winners
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all touch-manipulation ${btnAmber}`}
        >
          <Megaphone className="w-4 h-4" /> 📢 Publish Winner Story to Website
        </button>
      ) : (
        <form onSubmit={handlePublish} className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
          <p className="text-amber-400 text-xs font-bold uppercase tracking-widest">Publish Winner Story</p>
          {err && <p className="text-red-400 text-xs">{err}</p>}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-gray-400 text-xs mb-1">Winner Name *</label>
              <input required value={form.winnerName} onChange={(e) => setForm((f) => ({ ...f, winnerName: e.target.value }))}
                className={inp} placeholder="Juan dela Cruz" />
            </div>
            <div>
              <label className="block text-gray-400 text-xs mb-1">Prize / Car Won *</label>
              <input required value={form.carName} onChange={(e) => setForm((f) => ({ ...f, carName: e.target.value }))}
                className={inp} placeholder="2025 Honda Civic RS" />
            </div>
            <div className="col-span-2">
              <label className="block text-gray-400 text-xs mb-1">Winner Quote *</label>
              <input required value={form.quote} onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
                className={inp} placeholder="I never thought I'd win! MyLuckyWheels made my dream come true." />
            </div>
            <div>
              <label className="block text-gray-400 text-xs mb-1">Photo URL (optional)</label>
              <input value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                className={inp} placeholder="https://…" />
            </div>
            <div>
              <label className="block text-gray-400 text-xs mb-1">Draw Date *</label>
              <input required type="date" value={form.drawnAt} onChange={(e) => setForm((f) => ({ ...f, drawnAt: e.target.value }))}
                className={inp} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-400 bg-gray-700 hover:bg-gray-600 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={busy}
              className={`flex-1 ${btnAmber} disabled:opacity-50`}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
              Publish Now
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

type Section = 'events' | 'claims';

const inp = 'w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition';
const btnPrimary = 'flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.97] text-white font-semibold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-indigo-600/20';
const btnDanger  = 'flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 active:scale-[0.97] text-white font-semibold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation';
const btnSuccess = 'flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] text-white font-semibold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-emerald-600/20';
const btnAmber   = 'flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 active:scale-[0.97] text-black font-bold py-3 px-5 rounded-xl transition-all disabled:opacity-40 text-sm touch-manipulation shadow-lg shadow-amber-500/20';
const sectionLabel = 'text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2';

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  LIVE:      'bg-red-500/15 text-red-300 border-red-500/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  CANCELLED: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_STYLES[status] ?? 'bg-gray-500/15 text-gray-400 border-gray-500/30'}`}>
      {status === 'LIVE' && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />}
      {status}
    </span>
  );
}

function ActivityLog({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<Array<{ seq: number; at: string; type: string; label: string; detail: string; proof: string | null }>>([]);
  const prevLen = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const ICONS: Record<string, string> = {
    EVENT_CREATED: '📋', SNAPSHOT_TAKEN: '📸', WITNESS_ADDED: '👤',
    WITNESS_APPROVED: '✅', LEGAL_AUTH_RECORDED: '🛡️', DRAW_STARTED: '🔴',
    TICKET_PICKED: '🎯', WINNER_REVEALED: '👁️', DRAW_COMPLETED: '🏁',
  };
  const poll = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/arena/events/${eventId}/activity-log`);
      if (!res.ok) return;
      const log = await res.json() as { entries: typeof entries };
      if (log.entries.length > prevLen.current) {
        prevLen.current = log.entries.length;
        setEntries(log.entries);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch { /* silent */ }
  }, [eventId]);
  useEffect(() => { poll(); const id = setInterval(poll, 3000); return () => clearInterval(id); }, [poll]);
  return (
    <div className="rounded-xl border border-gray-700 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-800/60 border-b border-gray-700">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-xs font-bold text-white">Transparency Log</span>
        <span className="ml-auto text-xs text-gray-500">{entries.length} actions</span>
      </div>
      <div className="max-h-44 overflow-y-auto divide-y divide-gray-800">
        {entries.length === 0
          ? <p className="text-gray-600 text-xs text-center py-6">No actions yet</p>
          : entries.map((e) => (
            <div key={e.seq} className="px-4 py-2.5 flex items-start gap-2.5">
              <span className="text-sm flex-shrink-0 mt-0.5">{ICONS[e.type] ?? '•'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-semibold leading-tight">{e.label}</p>
                <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{e.detail}</p>
              </div>
              <span className="text-gray-600 text-[10px] font-mono flex-shrink-0 mt-0.5">
                {new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))
        }
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

// ── Live draw controls ────────────────────────────────────────────────────────

function LiveDrawControls({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [busy, setBusy]               = useState('');
  const [err, setErr]                 = useState('');
  const [scrambleSec, setScrambleSec] = useState(30);
  const [wheelSpeed, setWheelSpeed] = useState(4);
  const [soundVolume, setSoundVolume] = useState(80);
  const [confettiIntensity, setConfettiIntensity] = useState(3);
  const [now, setNow]                 = useState(Date.now());
  const { playTicketReveal, playWinnerBlast } = useSoundEngine();

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);

  const ev = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }>; maxTickets?: number };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number | null; winnerName?: string | null; revealedAt?: string }>;
    scrambleStartedAt?: string;
    scrambleDurationSec?: number;
  };

  const prizes: Array<{ label: string }> = ev.raffle?.prizes?.length ? ev.raffle.prizes : [{ label: 'Grand Prize' }];
  const picks = ev.liveDrawPicks ?? [];
  const allRevealed = prizes.length > 0 && picks.filter((p) => p.isRevealed).length === prizes.length;
  const scrambleStartedAt   = ev.scrambleStartedAt ?? null;
  const scrambleDurationSec = ev.scrambleDurationSec ?? null;
  const scrambleActive = scrambleStartedAt && scrambleDurationSec
    ? (now - new Date(scrambleStartedAt).getTime()) / 1000 < scrambleDurationSec : false;
  const scrambleRemaining = scrambleStartedAt && scrambleDurationSec
    ? Math.max(0, scrambleDurationSec - (now - new Date(scrambleStartedAt).getTime()) / 1000) : 0;

  const pendingRevealPick = picks.find((p) => !p.isRevealed);
  const activePickIdx = (() => {
    if (pendingRevealPick) return -1;
    for (let i = 0; i < prizes.length; i++) {
      const pick = picks.find((p) => p.prizeIndex === i);
      if (!pick) {
        const prevOk = prizes.slice(0, i).every((_, j) => picks.find((p) => p.prizeIndex === j)?.isRevealed === true);
        return prevOk ? i : -1;
      }
    }
    return -1;
  })();
  const activePrizeIdx = pendingRevealPick ? pendingRevealPick.prizeIndex : activePickIdx;
  const lastRevealedAt = picks.filter((p) => p.isRevealed).reduce((max, p) => {
    const t = p.revealedAt; return t ? Math.max(max, new Date(t).getTime()) : max;
  }, 0);
  const scrambleWasStarted = !!scrambleStartedAt && activePickIdx >= 0
    && !picks.find((p) => p.prizeIndex === activePickIdx)
    && new Date(scrambleStartedAt).getTime() > lastRevealedAt;

  const autoPickFiredRef = useRef<string>('');
  useEffect(() => {
    if (scrambleWasStarted && !scrambleActive && activePickIdx >= 0) {
      const key = `${event.id}-${activePickIdx}-${scrambleStartedAt}`;
      if (autoPickFiredRef.current !== key) {
        autoPickFiredRef.current = key;
        adminApi.pickPrize(event.id, activePickIdx).then(onRefresh).catch(() => {});
      }
    }
  }, [scrambleWasStarted, scrambleActive, activePickIdx, event.id, scrambleStartedAt, onRefresh]);

  const handleReveal = useCallback(() => {
    if (!pendingRevealPick || pendingRevealPick.isRevealed) return;
    adminApi.revealPrize(event.id, pendingRevealPick.prizeIndex).then(onRefresh).catch(() => {});
  }, [pendingRevealPick, event.id, onRefresh]);

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  function handleReset() {
    if (!confirm('Reset the draw? This clears all picks and scramble data. Only allowed before any winner is revealed.')) return;
    act('reset', () => adminApi.resetDraw(event.id));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {prizes.map((prize, idx) => {
          const pick = picks.find((p) => p.prizeIndex === idx);
          const isRevealed = pick?.isRevealed ?? false;
          const isPicked = !!pick && !isRevealed;
          const isActive = idx === activePrizeIdx;
          return (
            <span key={idx} className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
              isRevealed ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : isPicked  ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              : isActive  ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300 animate-pulse'
                          : 'bg-gray-800 border-gray-700 text-gray-500'
            }`}>
              {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '🔒'} {prize.label}
            </span>
          );
        })}
      </div>

      {(activePrizeIdx >= 0 || !!pendingRevealPick) && (
        <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 overflow-hidden">
          <div className="px-4 py-2.5 bg-indigo-500/10 border-b border-indigo-500/15 flex items-center gap-2">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Now Drawing</span>
            <span className="text-white font-black text-sm">
              {prizes[activePrizeIdx >= 0 ? activePrizeIdx : pendingRevealPick!.prizeIndex]?.label}
            </span>
            <span className="ml-auto text-[10px] text-indigo-400 font-semibold">
              Prize {(activePrizeIdx >= 0 ? activePrizeIdx : pendingRevealPick!.prizeIndex) + 1} of {prizes.length}
            </span>
          </div>
          <div className="p-4 space-y-3">
            {!pendingRevealPick && activePickIdx >= 0 && (
              <>
                <div className="space-y-3">
                  <div>
                    <p className={sectionLabel}>Spin duration</p>
                    <div className="grid grid-cols-4 gap-2">
                      {[10, 20, 30, 60].map((s) => (
                        <button key={s} onClick={() => setScrambleSec(s)}
                          className={`py-2.5 rounded-lg text-sm font-bold border transition-all active:scale-95 touch-manipulation ${
                            scrambleSec === s ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-400'
                          }`}>{s}s</button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className={sectionLabel}>Wheel Speed: {wheelSpeed} rev/s</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">Slow</span>
                      <input type="range" min="1" max="8" step="0.5" value={wheelSpeed}
                        onChange={(e) => setWheelSpeed(parseFloat(e.target.value))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-500"
                      />
                      <span className="text-xs text-gray-500">Fast</span>
                    </div>
                  </div>
                  
                  <div>
                    <p className={sectionLabel}>Sound Volume: {soundVolume}%</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">Low</span>
                      <input type="range" min="0" max="100" step="5" value={soundVolume}
                        onChange={(e) => setSoundVolume(parseInt(e.target.value))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500"
                      />
                      <span className="text-xs text-gray-500">High</span>
                    </div>
                  </div>
                  
                  <div>
                    <p className={sectionLabel}>Confetti Intensity: {confettiIntensity}/5</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">Low</span>
                      <input type="range" min="1" max="5" step="1" value={confettiIntensity}
                        onChange={(e) => setConfettiIntensity(parseInt(e.target.value))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-500"
                      />
                      <span className="text-xs text-gray-500">High</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => {
                  localStorage.setItem('bys-wheel-speed', wheelSpeed.toString());
                  localStorage.setItem('bys-sound-volume', soundVolume.toString());
                  localStorage.setItem('bys-confetti-intensity', confettiIntensity.toString());
                  act('scramble', () => adminApi.startScramble(event.id, scrambleSec));
                }}
                  disabled={!!busy || !!scrambleActive} className={`w-full ${btnPrimary}`}>
                  {busy === 'scramble' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  {scrambleActive ? `🎡 Wheel Spinning… ${scrambleRemaining.toFixed(1)}s` : `🎡 Spin Wheel — ${prizes[activePickIdx]?.label ?? 'Prize'}`}
                </button>
                {scrambleActive && (
                  <div className="flex justify-center pt-2">
                    <div className="flex items-center gap-3 px-6 py-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30">
                      <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                      <span className="text-indigo-300 font-bold text-sm">Wheel spinning… {scrambleRemaining.toFixed(1)}s</span>
                    </div>
                  </div>
                )}
              </>
            )}

            {pendingRevealPick && !pendingRevealPick.isRevealed && (
              <div className="flex flex-col items-center gap-4 pt-2">
                <button
                  onClick={handleReveal}
                  className={`${btnAmber} text-base px-8 py-4`}
                >
                  👁️ REVEAL WINNER
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {allRevealed && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 text-center">All prizes revealed — finalize to close & notify winners.</p>
          <button onClick={() => { if (!confirm('Finalize and close the raffle? This is irreversible.')) return; act('finalize', () => adminApi.executeDraw(event.id)); }}
            disabled={!!busy} className={`w-full ${btnSuccess}`}>
            {busy === 'finalize' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Finalize & Close Raffle
          </button>
        </div>
      )}

      <div className="rounded-xl border border-gray-700 overflow-hidden">
        <div className="px-4 py-2.5 bg-gray-800/60 border-b border-gray-700">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Additional Controls</p>
        </div>
        <div className="p-3">
          <button
            onClick={handleReset}
            disabled={!!busy || picks.some((p) => p.isRevealed)}
            title={picks.some((p) => p.isRevealed) ? 'Cannot reset after reveal' : 'Reset draw (clears picks, before any reveal)'}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 py-2.5 rounded-xl hover:bg-red-500/15 transition-colors disabled:opacity-30 touch-manipulation">
            {busy === 'reset' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            Reset Draw
          </button>
        </div>
      </div>

      <ActivityLog eventId={event.id} />
      {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">{err}</p>}
    </div>
  );
}

// Rest of the file continues with GateStatus, EventCard, ClaimsPanel, CreateEventForm, and AdminArenaPage...
// (keeping the rest of the original file unchanged)
