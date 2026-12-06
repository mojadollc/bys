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
                className={inp} placeholder="I never thought I'd win! BYS made my dream come true." />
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

// ── Admin Roulette Wheel — spins then snaps to winning ticket, auto-reveals ──────
// Phases: idle → spinning → snapping → done
type WheelPhase = 'idle' | 'spinning' | 'snapping' | 'done';

const ADMIN_SEGMENTS = 16;
const ADMIN_TWO_PI = Math.PI * 2;
const ADMIN_SEG_COLORS = [
  '#8338EC','#FFBE0B','#FB5607','#FF006E','#3A86FF','#FFBE0B','#8338EC','#FB5607',
  '#8338EC','#FFBE0B','#FB5607','#FF006E','#3A86FF','#FFBE0B','#8338EC','#FB5607',
];

function buildAdminNums(max: number): number[] {
  const s = new Set<number>();
  while (s.size < ADMIN_SEGMENTS) s.add(Math.floor(Math.random() * max) + 1);
  return Array.from(s);
}

function AdminRouletteWheel({ ticketNumber, maxTickets, phase, onDone }: {
  ticketNumber: number | null;
  maxTickets: number;
  phase: WheelPhase;
  onDone: () => void;
}) {
  const max = Math.max(maxTickets, ADMIN_SEGMENTS + 1);
  const [nums, setNums] = useState<number[]>(() => buildAdminNums(max));
  const angleRef = useRef(0);
  const rafRef = useRef<number>(0);
  const lastTRef = useRef(0);
  const prevSegRef = useRef(-1);
  const [displayAngle, setDisplayAngle] = useState(0);
  const [pointerDeg, setPointerDeg] = useState(0);
  const pointerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneFired = useRef(false);
  const reshuffleRef = useRef(0);

  const kickPointer = useCallback((slow: boolean) => {
    if (pointerTimer.current) clearTimeout(pointerTimer.current);
    setPointerDeg(slow ? -22 : -10);
    pointerTimer.current = setTimeout(() => {
      setPointerDeg(4);
      setTimeout(() => setPointerDeg(0), 50);
    }, slow ? 200 : 80);
  }, []);

  // Spinning phase — free spin with reshuffling numbers
  useEffect(() => {
    if (phase !== 'spinning') {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    doneFired.current = false;
    prevSegRef.current = -1;
    lastTRef.current = performance.now();
    const segAngle = ADMIN_TWO_PI / ADMIN_SEGMENTS;
    const vel = ADMIN_TWO_PI * 3.5; // 3.5 rev/s

    function frame(now: number) {
      const dt = Math.min((now - lastTRef.current) / 1000, 0.05);
      lastTRef.current = now;
      angleRef.current = (angleRef.current + vel * dt) % ADMIN_TWO_PI;
      setDisplayAngle(angleRef.current);
      reshuffleRef.current += dt;
      if (reshuffleRef.current > 0.06) {
        reshuffleRef.current = 0;
        setNums(buildAdminNums(max));
      }
      const seg = Math.floor(((angleRef.current % ADMIN_TWO_PI) + ADMIN_TWO_PI) % ADMIN_TWO_PI / segAngle);
      if (seg !== prevSegRef.current) {
        prevSegRef.current = seg;
        kickPointer(false);
      }
      rafRef.current = requestAnimationFrame(frame);
    }
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, max, kickPointer]);

  // Snapping phase — ease-out to winning ticket
  useEffect(() => {
    if (phase !== 'snapping' || ticketNumber === null) return;
    cancelAnimationFrame(rafRef.current);

    const winIdx = Math.floor(Math.random() * ADMIN_SEGMENTS);
    const newNums = buildAdminNums(max);
    newNums[winIdx] = ticketNumber;
    setNums(newNums);

    const segAngle = ADMIN_TWO_PI / ADMIN_SEGMENTS;
    const segCenter = winIdx * segAngle + segAngle / 2 - Math.PI / 2;
    const pointer = (ADMIN_TWO_PI * 3) / 4;
    let target = ((pointer - segCenter) % ADMIN_TWO_PI + ADMIN_TWO_PI) % ADMIN_TWO_PI;
    target += ADMIN_TWO_PI * 3.5;

    const startAngle = angleRef.current;
    let start: number | null = null;
    const DURATION = 2800;

    function easeOut(t: number) {
      return 1 - Math.pow(1 - t, 4);
    }

    function frame(now: number) {
      if (start === null) start = now;
      const t = Math.min((now - start) / DURATION, 1);
      const angle = startAngle + (target - startAngle) * easeOut(t);
      angleRef.current = angle % ADMIN_TWO_PI;
      setDisplayAngle(angleRef.current);

      const totalDeg = (angle * 180) / Math.PI;
      const seg = Math.floor(totalDeg / (360 / ADMIN_SEGMENTS));
      if (seg !== prevSegRef.current) {
        prevSegRef.current = seg;
        kickPointer(t > 0.5);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else if (!doneFired.current) {
        doneFired.current = true;
        kickPointer(true);
        onDone();
      }
    }
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, ticketNumber, max, kickPointer, onDone]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  if (phase === 'idle') return null;

  const SIZE = 260;
  const CANVAS = SIZE + 50;
  const OFF = 25;
  const CCX = SIZE / 2 + OFF;
  const CCY = SIZE / 2 + OFF;
  const R = SIZE / 2 - 14;
  const segAngle = ADMIN_TWO_PI / ADMIN_SEGMENTS;
  const digits = (ticketNumber ?? 0) >= 10000 ? 5 : 4;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: CANVAS, height: CANVAS }}>
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: phase === 'done' ? '0 0 50px 15px #22C55E' : '0 0 30px 8px #8338EC',
            opacity: 0.4,
          }}
        />
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox={`0 0 ${CANVAS} ${CANVAS}`}
          style={{ transform: `rotate(${displayAngle}rad)`, willChange: 'transform' }}
        >
          {nums.map((num, i) => {
            const sA = i * segAngle - Math.PI / 2;
            const eA = sA + segAngle;
            const mA = sA + segAngle / 2;
            const x1 = CCX + R * Math.cos(sA);
            const y1 = CCY + R * Math.sin(sA);
            const x2 = CCX + R * Math.cos(eA);
            const y2 = CCY + R * Math.sin(eA);
            const tx = CCX + R * 0.68 * Math.cos(mA);
            const ty = CCY + R * 0.68 * Math.sin(mA);
            const isWinner = phase === 'done' && num === ticketNumber;

            return (
              <g key={i}>
                <path
                  d={`M ${CCX} ${CCY} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`}
                  fill={isWinner ? '#22C55E' : (ADMIN_SEG_COLORS[i] ?? '#8338EC')}
                  stroke="#1a1a2e"
                  strokeWidth="2"
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="12"
                  fontFamily="monospace"
                  fontWeight="900"
                  fill="#fff"
                  transform={`rotate(${mA * 180 / Math.PI + 90},${tx},${ty})`}
                >
                  {String(num).padStart(digits, '0')}
                </text>
              </g>
            );
          })}
          <circle cx={CCX} cy={CCY} r={32} fill="#8338EC" stroke="#FFBE0B" strokeWidth="4" />
          <text x={CCX} y={CCY} textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#fff" fontWeight="900">✶</text>
        </svg>
        <div
          className="absolute left-1/2 z-10"
          style={{
            top: '-5%',
            transform: `translateX(-50%) rotate(${pointerDeg}deg)`,
            transformOrigin: '50% 80%',
            transition: pointerDeg === 0 ? 'transform 60ms ease-out' : 'none',
            filter: 'drop-shadow(0 6px 0 rgba(131,56,236,0.4))',
          }}
        >
          <svg width="36" height="48" viewBox="0 0 68 82" overflow="visible">
            <path d="M34 78 5 13Q0 2 13 2h42q13 0 8 11L34 78Z" fill="#FF006E" stroke="#8338EC" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="34" cy="15" r="7" fill="#FFBE0B" />
          </svg>
        </div>
      </div>
      {phase === 'done' && ticketNumber !== null && (
        <p className="font-black font-mono text-3xl text-amber-400" style={{ textShadow: '0 0 20px #F0AE02' }}>
          #{String(ticketNumber).padStart(digits, '0')}
        </p>
      )}
      {phase === 'snapping' && (
        <p className="text-indigo-300 text-sm font-bold uppercase tracking-widest animate-pulse">⏳ Slowing down…</p>
      )}
      {phase === 'spinning' && (
        <p className="text-indigo-300 text-sm font-bold uppercase tracking-widest animate-pulse">🎡 Spinning…</p>
      )}
    </div>
  );
}

function LiveDrawControls({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [busy, setBusy]               = useState('');
  const [err, setErr]                 = useState('');
  const [scrambleSec, setScrambleSec] = useState(30);
  const [now, setNow]                 = useState(Date.now());
  const [wheelPhase, setWheelPhase]   = useState<WheelPhase>('idle');
  const { playTicketReveal, playWinnerBlast } = useSoundEngine();

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);

  const ev = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }>; maxTickets?: number };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number | null; winnerName?: string | null; revealedAt?: string }>;
    scrambleStartedAt?: string;
    scrambleDurationSec?: number;
  };

  const prizes: Array<{ label: string }> = ev.raffle?.prizes?.length ? ev.raffle.prizes : [{ label: 'Grand Prize' }];
  const maxTickets = ev.raffle?.maxTickets ?? 100;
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

  // Auto-pick when scramble ends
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

  // When pick arrives, start wheel spin then snap to ticket
  useEffect(() => {
    if (pendingRevealPick && !pendingRevealPick.isRevealed) {
      if (wheelPhase === 'idle') {
        setWheelPhase('spinning');
        setTimeout(() => setWheelPhase('snapping'), 2000);
      }
    }
  }, [pendingRevealPick, wheelPhase]);

  // When wheel finishes, show reveal button (admin must click to broadcast)
  const handleWheelDone = useCallback(() => {
    if (!pendingRevealPick || pendingRevealPick.isRevealed) return;
    playTicketReveal();
    playWinnerBlast();
    adminApi.revealPrize(event.id, pendingRevealPick.prizeIndex).then(onRefresh).catch(() => {});
  }, [pendingRevealPick, event.id, playTicketReveal, playWinnerBlast, onRefresh]);

  // Reset wheel when moving to next prize
  useEffect(() => {
    if (!pendingRevealPick && wheelPhase !== 'idle') {
      setWheelPhase('idle');
    }
  }, [pendingRevealPick, wheelPhase]);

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
      {/* Prize status pills */}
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

      {/* Active prize controls */}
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
            {/* ── SPIN WHEEL button for current prize ── */}
            {!pendingRevealPick && activePickIdx >= 0 && (
              <>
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
                <button onClick={() => act('scramble', () => adminApi.startScramble(event.id, scrambleSec))}
                  disabled={!!busy || !!scrambleActive} className={`w-full ${btnPrimary}`}>
                  {busy === 'scramble' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  {scrambleActive ? `🎡 Wheel Spinning… ${scrambleRemaining.toFixed(1)}s` : `🎡 Spin Wheel — ${prizes[activePickIdx]?.label ?? 'Prize'}`}
                </button>
                {/* Show spinning wheel during scramble */}
                {scrambleActive && (
                  <div className="flex justify-center pt-2">
                    <AdminRouletteWheel
                      ticketNumber={null}
                      maxTickets={maxTickets}
                      phase="spinning"
                      onDone={() => {}}
                    />
                  </div>
                )}
              </>
            )}

            {/* ── WHEEL SPINNING & SNAPPING for reveal ── */}
            {pendingRevealPick && !pendingRevealPick.isRevealed && wheelPhase !== 'idle' && (
              <div className="flex flex-col items-center gap-4 pt-2">
                <AdminRouletteWheel
                  ticketNumber={pendingRevealPick.ticketNumber ?? null}
                  maxTickets={maxTickets}
                  phase={wheelPhase}
                  onDone={() => setWheelPhase('done')}
                />
                {wheelPhase === 'done' && !pendingRevealPick.isRevealed && (
                  <button
                    onClick={handleWheelDone}
                    className={`${btnAmber} text-base px-8 py-4`}
                  >
                    👁️ REVEAL WINNER
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Finalize */}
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

      {/* ── Additional Controls ── */}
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

// ── Gate status ───────────────────────────────────────────────────────────────
function GateStatus({ event }: { event: AdminDrawEvent }) {
  const hasMechanic = !!event.mechanic;
  const hasWitness  = (event.witnesses ?? []).some((w) => w.status === 'APPROVED');
  const hasSnapshot = (event._count?.snapshots ?? 0) > 0;
  const allGreen    = hasMechanic && hasWitness && hasSnapshot;
  const count       = [hasMechanic, hasWitness, hasSnapshot].filter(Boolean).length;
  return (
    <div className={`rounded-xl p-4 border space-y-3 ${allGreen ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-amber-500/20 bg-amber-500/5'}`}>
      <div className="flex items-center justify-between">
        <p className={`font-semibold text-sm ${allGreen ? 'text-emerald-400' : 'text-amber-400'}`}>
          {allGreen ? '✅ All gates passed' : '⚠️ Complete all gates to go live'}
        </p>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${allGreen ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>{count}/3</span>
      </div>
      <div className="space-y-2">
        {[
          { ok: hasSnapshot, label: 'Ticket pool snapshot taken' },
          { ok: hasWitness,  label: 'At least one approved witness' },
          { ok: hasMechanic, label: 'Legal authorization recorded' },
        ].map(({ ok, label }) => (
          <div key={label} className={`flex items-center gap-2.5 text-sm ${ok ? 'text-emerald-400' : 'text-gray-500'}`}>
            {ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <div className="w-4 h-4 rounded-full border-2 border-gray-600 flex-shrink-0" />}
            <span className={ok ? '' : 'opacity-50'}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Event card ────────────────────────────────────────────────────────────────
function EventCard({ event, open, setOpen, onRefresh }: {
  event: AdminDrawEvent; open: boolean;
  setOpen: (v: boolean) => void; onRefresh: () => void;
}) {
  const [busy, setBusy]         = useState('');
  const [err, setErr]           = useState('');
  const [wName, setWName]       = useState('');
  const [wRole, setWRole]       = useState('');
  const [authRef, setAuthRef]   = useState('');
  const [mechDesc, setMechDesc] = useState('');

  // ── Auto-fill legal auth fields when card opens ──
  useEffect(() => {
    if (!open || event.mechanic) return;
    // Generate AUTH-YYYY-MMDD ref from the event's scheduled date
    const d = new Date(event.scheduledAt);
    const year  = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day   = String(d.getDate()).padStart(2, '0');
    setAuthRef(`AUTH-${year}-${month}${day}`);
    // Auto-fill mechanic description
    const raffleName = event.raffle?.title ?? 'this raffle';
    setMechDesc(
      `Electronic random draw conducted via the BYS Draw Arena platform. ` +
      `All eligible paid tickets for "${raffleName}" are entered into the system. ` +
      `A cryptographically random selection is made from the verified ticket pool snapshot. ` +
      `The draw is conducted live and streamed publicly for full transparency.`
    );
    // Auto-fill admin name + role from JWT profile
    authApi.getProfile().then((user) => {
      setWName(user.name);
      setWRole(user.role === 'ADMIN' ? 'Draw Administrator' : 'Sub-Administrator');
    }).catch(() => {});
  }, [open, event.mechanic, event.scheduledAt, event.raffle?.title]);

  const evData = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }> };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number; winnerName?: string }>;
  };
  const eventPrizes: Array<{ label: string }> = evData.raffle?.prizes?.length ? evData.raffle.prizes : [{ label: 'Grand Prize' }];
  const eventPicks = evData.liveDrawPicks ?? [];
  const isLive = event.status === 'LIVE';
  const isCompleted = event.status === 'COMPLETED';

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  return (
    <div className={`rounded-2xl border overflow-hidden transition-all ${
      isLive ? 'border-red-500/40 shadow-lg shadow-red-500/10' : 'border-gray-700'
    } bg-gray-800/50`}>
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-gray-800/80 transition-colors touch-manipulation select-none">
        <StatusBadge status={event.status} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm truncate">{event.title}</p>
          <p className="text-gray-500 text-xs mt-0.5">
            {event.raffle?.title ?? '—'} · {new Date(event.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isLive && (
            <Link href={`/arena/live/${event.id}`} target="_blank" onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1.5 rounded-lg hover:bg-emerald-500/20 transition-colors">
              <ExternalLink className="w-3 h-3" /> Arena
            </Link>
          )}
          {!isCompleted && (
            <button type="button" onClick={(e) => { e.stopPropagation(); if (!confirm(`Delete "${event.title}"?`)) return; act('delete', () => adminApi.deleteDrawEvent(event.id)); }}
              disabled={!!busy} className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40 touch-manipulation">
              {busy === 'delete' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-gray-700/60 px-4 pb-5 pt-4 space-y-5">
          {/* Pre-Draw Compliance */}
          {!isCompleted && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-white text-[10px] font-black flex-shrink-0">1</span>
                <p className="text-sm font-bold text-white">Pre-Draw Compliance</p>
              </div>
              <GateStatus event={event} />
              {/* Snapshot */}
              <div className="space-y-2">
                <p className={sectionLabel}><Camera className="w-3 h-3 inline mr-1 text-indigo-400" />Ticket Pool Snapshot</p>
                {(event.snapshots ?? []).length > 0 ? (
                  <div className="space-y-1.5">
                    {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                      <div key={s.id} className="text-xs font-mono bg-gray-900 border border-gray-700 rounded-lg px-3 py-2.5 break-all">
                        <span className="text-emerald-400 font-bold">{s.ticketCount} tickets</span>
                        <span className="text-gray-600"> · {s.participantCount} participants · {s.ticketPoolHash.slice(0, 12)}…</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-gray-600 text-xs">No snapshot taken yet.</p>}
                <button onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))} disabled={!!busy}
                  className="flex items-center gap-2 text-sm font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2.5 rounded-xl hover:bg-indigo-500/15 transition-colors disabled:opacity-40 touch-manipulation">
                  {busy === 'snapshot' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  Take Snapshot
                </button>
              </div>
              {/* Witnesses */}
              <div className="space-y-2">
                <p className={sectionLabel}><UserCheck className="w-3 h-3 inline mr-1 text-violet-400" />Witnesses</p>
                {(event.witnesses ?? []).length > 0 && (
                  <div className="space-y-1.5 mb-2">
                    {(event.witnesses as AdminWitness[]).map((w) => (
                      <div key={w.id} className="flex items-center justify-between bg-gray-900 border border-gray-700 rounded-xl px-3 py-2.5 gap-3">
                        <div className="min-w-0">
                          <p className="text-white text-sm font-semibold truncate">{w.witnessName}</p>
                          <p className="text-gray-500 text-xs">{w.witnessRole}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${w.status === 'APPROVED' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-amber-400 border-amber-500/30 bg-amber-500/10'}`}>{w.status}</span>
                          {w.status === 'PENDING' && (
                            <button onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))} disabled={!!busy}
                              className="text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-lg hover:bg-indigo-500/20 transition-colors disabled:opacity-40 touch-manipulation">
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Witness name" className={inp} />
                    {wName && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">AUTO</span>}
                  </div>
                  <div className="relative">
                    <input value={wRole} onChange={(e) => setWRole(e.target.value)} placeholder="Role / Title" className={inp} />
                    {wRole && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">AUTO</span>}
                  </div>
                </div>
                <button onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                  disabled={!!busy || !wName || !wRole}
                  className="flex items-center gap-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl transition-colors disabled:opacity-40 touch-manipulation shadow-lg shadow-indigo-600/20">
                  {busy === 'witness' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
                  Add Witness
                </button>
              </div>
              {/* Legal Auth */}
              <div className="space-y-2">
                <p className={sectionLabel}><ShieldCheck className="w-3 h-3 inline mr-1 text-emerald-400" />Legal Authorization</p>
                {event.mechanic ? (
                  <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-3 space-y-1">
                    <p className="text-emerald-400 font-semibold text-sm">✅ Recorded</p>
                    <p className="text-gray-400 text-xs">Ref: <span className="text-white font-semibold">{event.mechanic.legalAuthRef}</span></p>
                    <p className="text-gray-400 text-xs">Method: <span className="text-white font-semibold">{event.mechanic.mechanicDesc}</span></p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <input value={authRef} onChange={(e) => setAuthRef(e.target.value)}
                        placeholder="Legal auth ref" className={inp} />
                      {authRef && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">AUTO</span>
                      )}
                    </div>
                    <div className="relative">
                      <textarea value={mechDesc} onChange={(e) => setMechDesc(e.target.value)}
                        placeholder="Draw mechanic description" rows={3}
                        className={`${inp} resize-none`} />
                      {mechDesc && (
                        <span className="absolute right-3 top-3 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">AUTO</span>
                      )}
                    </div>
                    <button onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                      disabled={!!busy || !authRef || !mechDesc}
                      className="flex items-center gap-2 text-sm font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-xl hover:bg-emerald-500/15 transition-colors disabled:opacity-40 touch-manipulation">
                      {busy === 'mechanic' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      Record Authorization
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Go Live */}
          {event.status === 'SCHEDULED' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center text-white text-[10px] font-black flex-shrink-0">2</span>
                <p className="text-sm font-bold text-white">Start the Draw</p>
              </div>
              <button onClick={() => act('live', () => adminApi.startLiveDraw(event.id))} disabled={!!busy}
                className={`w-full ${btnDanger} py-4 text-base font-black shadow-xl shadow-red-600/25`}>
                {busy === 'live' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Radio className="w-5 h-5" />}
                🔴 Go Live — Start Draw
              </button>
            </div>
          )}

          {/* Live controls */}
          {isLive && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center text-white text-[10px] font-black flex-shrink-0">2</span>
                <p className="text-sm font-bold text-white">Live Draw Controls</p>
              </div>
              <LiveDrawControls event={event} onRefresh={onRefresh} />
            </div>
          )}

          {/* Completed results */}
          {isCompleted && eventPicks.filter((p) => p.isRevealed).length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-sm font-bold text-white">🏆 Draw Results</p>
                <div className="flex items-center gap-2">
                  <Link href={`/arena/winners/${event.raffleId}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 rounded-lg hover:bg-amber-500/15 transition-colors touch-manipulation">
                    <Trophy className="w-3 h-3" /> Winners Page
                  </Link>
                  <Link href={`/arena/live/${event.id}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 rounded-lg hover:bg-indigo-500/15 transition-colors touch-manipulation">
                    <ExternalLink className="w-3 h-3" /> Arena
                  </Link>
                </div>
              </div>
              <div className="space-y-2">
                {eventPicks.filter((p) => p.isRevealed).map((p) => (
                  <div key={p.prizeIndex} className="relative overflow-hidden bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-xl" />
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-wide">{eventPrizes[p.prizeIndex]?.label ?? `Prize ${p.prizeIndex + 1}`}</p>
                      <p className="text-white font-bold text-sm truncate">{p.winnerName ?? '—'}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-gray-600 text-[10px]">Ticket</p>
                      <p className="text-indigo-400 font-black font-mono text-sm">#{String(p.ticketNumber ?? 0).padStart(4, '0')}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Publish Winner Story button */}
              <PublishWinnerStoryButton event={event} prizes={eventPrizes} picks={eventPicks.filter((p) => p.isRevealed)} />
            </div>
          )}

          {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">{err}</p>}
        </div>
      )}
    </div>
  );
}

// ── Claims panel ──────────────────────────────────────────────────────────────
function ClaimsPanel() {
  const [claims, setClaims]   = useState<AdminWinnerClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy]       = useState('');

  useEffect(() => {
    adminApi.listClaims().then(setClaims).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function review(id: string, status: 'APPROVED' | 'REJECTED', note: string) {
    setBusy(id);
    try {
      await adminApi.reviewClaim(id, status, note);
      setClaims((cs) => cs.map((c) => c.id === id ? { ...c, status } : c));
    } finally { setBusy(''); }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>;
  if (claims.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-600">
      <Trophy className="w-10 h-10" />
      <p className="text-sm">No claims submitted yet</p>
    </div>
  );

  const pending  = claims.filter((c) => c.status === 'PENDING');
  const reviewed = claims.filter((c) => c.status !== 'PENDING');

  return (
    <div className="space-y-4">
      {pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-amber-400 uppercase tracking-widest">Pending Review ({pending.length})</p>
          {pending.map((c) => (
            <div key={c.id} className="bg-gray-800/60 border border-amber-500/20 rounded-2xl px-4 py-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-white text-sm">{c.fullName}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{c.draw?.raffle?.title} · {c.contactEmail}</p>
                  <p className="text-gray-600 text-[11px] font-mono mt-1">ID: {c.idDocRef}</p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-amber-500/15 text-amber-400 border-amber-500/30 flex-shrink-0">PENDING</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => review(c.id, 'APPROVED', 'ID verified')} disabled={!!busy}
                  className="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2.5 rounded-xl hover:bg-emerald-500/15 transition-colors disabled:opacity-40 touch-manipulation">
                  {busy === c.id ? <Loader2 className="w-4 h-4 animate-spin" /> : '✅'} Approve
                </button>
                <button onClick={() => review(c.id, 'REJECTED', 'ID mismatch')} disabled={!!busy}
                  className="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold text-red-400 bg-red-500/10 border border-red-500/20 py-2.5 rounded-xl hover:bg-red-500/15 transition-colors disabled:opacity-40 touch-manipulation">
                  ❌ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {reviewed.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Reviewed ({reviewed.length})</p>
          {reviewed.map((c) => (
            <div key={c.id} className="bg-gray-800/40 border border-gray-700 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-white text-sm truncate">{c.fullName}</p>
                <p className="text-gray-500 text-xs">{c.draw?.raffle?.title}</p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${
                c.status === 'APPROVED' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-red-500/15 text-red-400 border-red-500/30'
              }`}>{c.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Create event form ─────────────────────────────────────────────────────────
const EMPTY_FORM = { raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' };

function CreateEventForm({ raffles, onCreated, onCancel }: {
  raffles: { id: string; title: string; status: string }[];
  onCreated: () => void; onCancel: () => void;
}) {
  const [form, setForm]         = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [err, setErr]           = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setCreating(true);
    try {
      await adminApi.createDrawEvent({
        raffleId: form.raffleId, title: form.title, description: form.description,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        youtubeVideoId: form.youtubeVideoId || undefined,
      });
      onCreated();
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Failed to create event'); }
    finally { setCreating(false); }
  }

  return (
    <div className="bg-gray-800/60 border border-gray-700 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <p className="font-bold text-white text-sm">New Draw Event</p>
        <button onClick={onCancel} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="p-4 space-y-3">
        {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">{err}</p>}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Raffle *</label>
          <select required value={form.raffleId} onChange={(e) => setForm((f) => ({ ...f, raffleId: e.target.value }))} className={inp}>
            <option value="">— Select a raffle —</option>
            {raffles.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.status})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Event Title *</label>
          <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="BYS December Draw" className={inp} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Scheduled At *</label>
            <input required type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} className={inp} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">YouTube ID</label>
            <input value={form.youtubeVideoId} onChange={(e) => setForm((f) => ({ ...f, youtubeVideoId: e.target.value }))} placeholder="dQw4w9WgXcQ" className={inp} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Description</label>
          <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Optional" className={inp} />
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-400 bg-gray-700 hover:bg-gray-600 transition-colors">Cancel</button>
          <button type="submit" disabled={creating} className={`flex-1 ${btnPrimary}`}>
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            Create Event
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminArenaPage() {
  const [section, setSection]           = useState<Section>('events');
  const [events, setEvents]             = useState<AdminDrawEvent[]>([]);
  const [raffles, setRaffles]           = useState<{ id: string; title: string; status: string }[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showCreate, setShowCreate]     = useState(false);
  const [demoMode, setDemoMode]         = useState(false);
  const [demoToggling, setDemoToggling] = useState(false);
  const [soundOn, setSoundOn]           = useState(true);
  const [seeding, setSeeding]           = useState(false);
  const [seedMsg, setSeedMsg]           = useState('');
  const [openMap, setOpenMap]           = useState<Record<string, boolean>>({});

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await adminApi.listDrawEvents();
      setEvents(data);
      setOpenMap((prev) => {
        if (Object.values(prev).some(Boolean)) return prev;
        const live = data.find((e) => e.status === 'LIVE');
        return live ? { [live.id]: true } : prev;
      });
    } catch { /* silent */ }
    finally { setLoading(false); }
  }

  useEffect(() => {
    loadEvents();
    adminApi.listRaffles().then(setRaffles).catch(() => {});
    adminApi.getDemoMode().then((r) => setDemoMode(r.enabled)).catch(() => {});
    setSoundOn(isSoundEnabled());
  }, []);

  function toggleSound() { const next = !soundOn; setSoundOn(next); setSoundEnabled(next); }

  async function toggleDemo() {
    setDemoToggling(true);
    try { const res = await adminApi.setDemoMode(!demoMode); setDemoMode(res.enabled); }
    finally { setDemoToggling(false); }
  }

  async function handleSeedSandbox() {
    if (!confirm('Delete any existing sandbox raffle and create a fresh one with 20 demo tickets?')) return;
    setSeeding(true); setSeedMsg('');
    try {
      const res = await adminApi.seedSandbox();
      setSeedMsg(`✅ ${res.message}`);
      await loadEvents();
    } catch (e: unknown) { setSeedMsg(`❌ ${e instanceof Error ? e.message : 'Failed'}`); }
    finally { setSeeding(false); }
  }

  const liveEvent = events.find((e) => e.status === 'LIVE');
  const scheduled = events.filter((e) => e.status === 'SCHEDULED');
  const completed = events.filter((e) => e.status === 'COMPLETED');

  return (
    <div className="space-y-5 pb-8">
      {/* Live banner */}
      {liveEvent && (
        <div className="rounded-2xl bg-red-600/10 border border-red-500/30 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            <div>
              <p className="text-white font-bold text-sm">LIVE NOW</p>
              <p className="text-red-300/70 text-xs">{liveEvent.title}</p>
            </div>
          </div>
          <Link href={`/arena/live/${liveEvent.id}`} target="_blank"
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 px-3 py-2 rounded-xl transition-colors flex-shrink-0">
            <ExternalLink className="w-3.5 h-3.5" /> View Arena
          </Link>
        </div>
      )}

      {/* Page header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Draw Arena</h1>
          <p className="text-xs text-gray-500 mt-0.5">{events.length} event{events.length !== 1 ? 's' : ''} · {liveEvent ? '1 live' : 'none live'}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={handleSeedSandbox} disabled={seeding} title="Seed sandbox"
            className={`p-2.5 rounded-xl border transition-all touch-manipulation ${seeding ? 'opacity-50' : 'bg-violet-500/10 border-violet-500/20 text-violet-400 hover:bg-violet-500/15'}`}>
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Beaker className="w-4 h-4" />}
          </button>
          <button onClick={toggleDemo} disabled={demoToggling} title={`Demo mode: ${demoMode ? 'ON' : 'OFF'}`}
            className={`p-2.5 rounded-xl border transition-all touch-manipulation ${demoMode ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300'}`}>
            {demoToggling ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
          </button>
          <button onClick={toggleSound} title={`Sound: ${soundOn ? 'ON' : 'OFF'}`}
            className={`p-2.5 rounded-xl border transition-all touch-manipulation ${soundOn ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300'}`}>
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {seedMsg && (
        <div className={`flex items-center gap-3 rounded-xl px-4 py-3 border text-xs ${
          seedMsg.startsWith('✅') ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-red-500/10 border-red-500/20 text-red-300'
        }`}>
          <span className="flex-1">{seedMsg}</span>
          <button onClick={() => setSeedMsg('')} className="text-base opacity-50 hover:opacity-100">×</button>
        </div>
      )}
      {demoMode && (
        <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
          <FlaskConical className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 text-sm font-semibold">Demo Mode is ON</p>
            <p className="text-amber-400/60 text-xs mt-0.5">Public Arena shows a scripted demo. Toggle off to restore live mode.</p>
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-800/60 border border-gray-700 p-1 rounded-xl">
        {(['events', 'claims'] as Section[]).map((s) => (
          <button key={s} onClick={() => setSection(s)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all touch-manipulation ${
              section === s ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'
            }`}>
            {s === 'events' ? '📅 Events' : '🏆 Claims'}
          </button>
        ))}
      </div>

      {/* Events tab */}
      {section === 'events' && (
        <div className="space-y-4">
          {!showCreate && (
            <button onClick={() => setShowCreate(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/15 transition-colors touch-manipulation">
              <Plus className="w-4 h-4" /> Create Draw Event
            </button>
          )}
          {showCreate && (
            <CreateEventForm raffles={raffles} onCreated={() => { setShowCreate(false); loadEvents(); }} onCancel={() => setShowCreate(false)} />
          )}
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-600">
              <Radio className="w-10 h-10" />
              <p className="text-sm">No draw events yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {liveEvent && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live
                  </p>
                  <EventCard key={liveEvent.id} event={liveEvent} open={!!openMap[liveEvent.id]}
                    setOpen={(v) => setOpenMap((m) => ({ ...m, [liveEvent.id]: v }))} onRefresh={loadEvents} />
                </div>
              )}
              {scheduled.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock className="w-3 h-3" /> Scheduled ({scheduled.length})
                  </p>
                  {scheduled.map((ev) => (
                    <EventCard key={ev.id} event={ev} open={!!openMap[ev.id]}
                      setOpen={(v) => setOpenMap((m) => ({ ...m, [ev.id]: v }))} onRefresh={loadEvents} />
                  ))}
                </div>
              )}
              {completed.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" /> Completed ({completed.length})
                  </p>
                  {completed.map((ev) => (
                    <EventCard key={ev.id} event={ev} open={!!openMap[ev.id]}
                      setOpen={(v) => setOpenMap((m) => ({ ...m, [ev.id]: v }))} onRefresh={loadEvents} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Claims tab */}
      {section === 'claims' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Winner Claims</h2>
          </div>
          <ClaimsPanel />
        </div>
      )}
    </div>
  );
}
