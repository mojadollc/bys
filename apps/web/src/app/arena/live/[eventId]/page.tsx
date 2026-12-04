'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { authApi, type LiveDrawState, type ActivityLogEntry } from '@/lib/auth/api';
import { useSoundEngine } from '@/hooks/useSoundEngine';
import { Trophy, Ticket, Radio, Loader2, CheckCircle2, ShieldCheck, Camera, UserCheck, Play, Eye, Flag, Clock } from 'lucide-react';

function pad(n: number) { return String(n).padStart(4, '0'); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function randomNum() { return Math.floor(Math.random() * 9999) + 1; }

// ── Activity Log ──────────────────────────────────────────────────────────────

const LOG_ICONS: Record<string, React.ReactNode> = {
  EVENT_CREATED:       <Flag className="w-3.5 h-3.5 text-blue-400" />,
  SNAPSHOT_TAKEN:      <Camera className="w-3.5 h-3.5 text-indigo-400" />,
  WITNESS_ADDED:       <UserCheck className="w-3.5 h-3.5 text-violet-400" />,
  WITNESS_APPROVED:    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />,
  LEGAL_AUTH_RECORDED: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
  DRAW_STARTED:        <Radio className="w-3.5 h-3.5 text-red-400" />,
  TICKET_PICKED:       <Play className="w-3.5 h-3.5 text-brand-400" />,
  WINNER_REVEALED:     <Eye className="w-3.5 h-3.5 text-amber-400" />,
  DRAW_COMPLETED:      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
};

function ActivityLog({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [newSeqs, setNewSeqs] = useState<Set<number>>(new Set());
  const prevLen  = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    try {
      const log = await authApi.getActivityLog(eventId);
      if (log.entries.length > prevLen.current) {
        const added = new Set(log.entries.slice(prevLen.current).map((e) => e.seq));
        setNewSeqs(added);
        setTimeout(() => setNewSeqs(new Set()), 3000);
        prevLen.current = log.entries.length;
        setEntries(log.entries);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch { /* silent */ }
  }, [eventId]);

  useEffect(() => { poll(); const id = setInterval(poll, 3000); return () => clearInterval(id); }, [poll]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-dark-700 flex-shrink-0">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        <span className="text-xs font-bold text-white uppercase tracking-widest">Live Transparency Log</span>
        <span className="ml-auto text-xs text-dark-400">{entries.length} actions</span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 min-h-0">
        {entries.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-dark-500">
            <Clock className="w-6 h-6" />
            <p className="text-xs">Waiting for draw activity…</p>
          </div>
        )}
        {entries.map((e) => (
          <div key={e.seq} className={`rounded-xl border px-3 py-2.5 space-y-1.5 transition-all duration-500 ${
            newSeqs.has(e.seq)
              ? 'border-brand-500/60 bg-brand-500/10 shadow-lg shadow-brand-500/10'
              : 'border-dark-700 bg-dark-800/60'
          }`}>
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0">{LOG_ICONS[e.type] ?? <Clock className="w-3.5 h-3.5 text-dark-400" />}</span>
              <span className="text-white text-xs font-semibold leading-tight flex-1">{e.label}</span>
              <span className="text-dark-500 text-xs font-mono flex-shrink-0">{fmtTime(e.at)}</span>
            </div>
            <p className="text-dark-300 text-xs leading-relaxed pl-5">{e.detail}</p>
            {e.proof && (
              <p className="text-dark-500 text-xs font-mono break-all leading-tight pl-5">
                🔐 {e.proof.length > 40 ? `${e.proof.slice(0, 20)}…${e.proof.slice(-12)}` : e.proof}
              </p>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="px-3 py-2 border-t border-dark-700 flex-shrink-0">
        <p className="text-dark-500 text-xs text-center">Every admin action is recorded here in real-time</p>
      </div>
    </div>
  );
}

// ── Scramble Grid ─────────────────────────────────────────────────────────────
// Always shows 4 rows × 10 cols = 40 cells of random ticket numbers.
// Numbers are drawn from the real pool range (up to 15,000+).
// During scramble: each tick replaces ~6 slots with new randoms + swaps 4 pairs.

const GRID_COLS = 10;
const GRID_ROWS = 4;
const DISPLAY   = GRID_COLS * GRID_ROWS; // 40

function padTicket(n: number, max: number) {
  const digits = max >= 10000 ? 5 : 4;
  return String(n).padStart(digits, '0');
}

function makePool(max: number): number[] {
  const set = new Set<number>();
  while (set.size < DISPLAY) set.add(Math.floor(Math.random() * max) + 1);
  return Array.from(set);
}

function ScrambleGrid({ ticketCount, running, slowdown, onTick }: { ticketCount: number; running: boolean; slowdown: number; onTick?: (isSlow: boolean) => void }) {
  const max = Math.max(ticketCount, DISPLAY + 1);
  const [nums, setNums]   = useState<number[]>(() => makePool(max));
  const [flash, setFlash] = useState<Set<number>>(new Set());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) { setNums(makePool(max)); setFlash(new Set()); }
    else setFlash(new Set());
  }, [running, max]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    // slowdown: 0 = full speed, 1 = fully stopped
    // interval: 110ms → 900ms, changes per tick: 6 → 1
    const interval = Math.round(110 + slowdown * 790);
    const changes  = Math.max(1, Math.round(6 - slowdown * 5));
    const swaps    = slowdown > 0.5 ? 0 : Math.max(0, Math.round(4 - slowdown * 8));

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      onTick?.(slowdown > 0.3);
      setNums((prev) => {
        const next = [...prev];
        const lit  = new Set<number>();
        for (let k = 0; k < changes; k++) {
          const i = Math.floor(Math.random() * DISPLAY);
          next[i] = Math.floor(Math.random() * max) + 1;
          lit.add(i);
        }
        for (let k = 0; k < swaps; k++) {
          const i = Math.floor(Math.random() * DISPLAY);
          const j = Math.floor(Math.random() * DISPLAY);
          lit.add(i); lit.add(j);
          [next[i], next[j]] = [next[j], next[i]];
        }
        setFlash(lit);
        return next;
      });
    }, interval);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, max, slowdown]);

  // Color shifts from brand-orange → amber → red as slowdown increases
  const cellActive = slowdown > 0.7
    ? 'bg-red-500 text-white scale-125 shadow-xl shadow-red-500/50 text-xs'
    : slowdown > 0.3
    ? 'bg-amber-500 text-white scale-115 shadow-lg shadow-amber-500/40 text-xs'
    : 'bg-brand-500 text-white scale-110 shadow-lg shadow-brand-500/40 text-xs';

  return (
    <div className="space-y-2 w-full">
      <div className="flex items-center justify-between px-1">
        <p className="text-dark-400 text-xs font-mono">
          Pool: <span className="text-dark-200 font-bold">{ticketCount.toLocaleString()}</span> tickets
        </p>
        <p className="text-dark-500 text-xs">{DISPLAY} shown</p>
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}>
        {nums.map((n, i) => (
          <div
            key={i}
            className={`rounded-lg text-center py-2 font-mono font-bold transition-all ${
              running && flash.has(i)
                ? cellActive
                : 'bg-dark-700 text-dark-300 border border-dark-600 text-xs'
            }`}
            style={{ transitionDuration: running && flash.has(i) ? '80ms' : `${Math.round(80 + slowdown * 400)}ms` }}
          >
            {padTicket(n, max)}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Scramble Countdown ────────────────────────────────────────────────────────

function ScrambleCountdown({ startedAt, durationSec, onSlowdown }: {
  startedAt: string;
  durationSec: number;
  onSlowdown: (v: number) => void;
}) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    function calc() {
      const elapsed = (Date.now() - new Date(startedAt).getTime()) / 1000;
      const rem = Math.max(0, durationSec - elapsed);
      setRemaining(rem);
      // slowdown ramps from 0 → 1 over the last 5 seconds
      const slowdown = rem <= 5 ? Math.max(0, Math.min(1, (5 - rem) / 5)) : 0;
      onSlowdown(slowdown);
    }
    calc();
    const id = setInterval(calc, 100);
    return () => clearInterval(id);
  }, [startedAt, durationSec, onSlowdown]);

  const pct = Math.max(0, (remaining / durationSec) * 100);
  const isSlow = remaining <= 5 && remaining > 0;
  const isVeryClose = remaining <= 2 && remaining > 0;

  return (
    <div className="space-y-2 text-center">
      <p className={`font-black text-5xl font-mono transition-colors duration-300 ${
        isVeryClose ? 'text-red-400 animate-pulse' : isSlow ? 'text-amber-400' : 'text-brand-400'
      }`}>
        {remaining.toFixed(1)}s
      </p>
      <div className="w-full bg-dark-700 rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-100 ${
            isVeryClose ? 'bg-red-500' : isSlow ? 'bg-amber-500' : 'bg-brand-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {isSlow && (
        <p className={`text-xs font-bold uppercase tracking-widest animate-pulse ${
          isVeryClose ? 'text-red-400' : 'text-amber-400'
        }`}>
          {isVeryClose ? '🔥 Almost there…' : '⏳ Slowing down…'}
        </p>
      )}
    </div>
  );
}

// ── Confetti ──────────────────────────────────────────────────────────────────

function Confetti() {
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    color: ['#f59e0b', '#6366f1', '#10b981', '#ef4444', '#3b82f6', '#ec4899', '#f97316'][i % 7],
    size: `${6 + Math.random() * 10}px`,
  }));
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      {pieces.map((p) => (
        <div key={p.id} className="absolute top-0 animate-confetti-fall"
          style={{ left: p.left, animationDelay: p.delay, width: p.size, height: p.size,
            backgroundColor: p.color, borderRadius: Math.random() > 0.5 ? '50%' : '2px' }} />
      ))}
    </div>
  );
}

// ── Ordinal helper ────────────────────────────────────────────────────────────

function ordinal(n: number) {
  const s = ['th','st','nd','rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

// ── Waiting For Pick Card ─────────────────────────────────────────────────────

function WaitingForPickCard({ status }: { status: 'scrambled' | 'starting'; prizeLabel?: string; prizeOrdinal?: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 700);
    return () => clearInterval(id);
  }, []);

  const isStarting = status === 'starting';

  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${
        blink
          ? (isStarting ? 'bg-indigo-500/30 scale-105' : 'bg-brand-500/30 scale-105')
          : (isStarting ? 'bg-indigo-500/10 scale-100' : 'bg-brand-500/10 scale-100')
      }`} />
      <div className={`relative border-2 rounded-3xl px-10 py-8 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink
          ? (isStarting
              ? 'bg-dark-800 border-indigo-400/80 shadow-2xl shadow-indigo-500/30'
              : 'bg-dark-800 border-brand-400/80 shadow-2xl shadow-brand-500/30')
          : (isStarting
              ? 'bg-dark-800 border-indigo-500/30 shadow-lg shadow-indigo-500/10'
              : 'bg-dark-800 border-brand-500/30 shadow-lg shadow-brand-500/10')
      }`}>
        <div className={`text-6xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>
          {isStarting ? '⏳' : '🎲'}
        </div>
        <div className="space-y-1">
          <p className={`font-black text-xl uppercase tracking-wide transition-all duration-700 ${
            blink
              ? (isStarting ? 'text-indigo-300' : 'text-brand-300')
              : (isStarting ? 'text-indigo-500' : 'text-brand-500')
          }`}>
            {isStarting ? 'Get Ready!' : 'Tickets Shuffled!'}
          </p>
          <p className="text-dark-300 text-sm">
            {isStarting
              ? 'Waiting for host to scramble the tickets'
              : 'Waiting for host to pick a winner…'}
          </p>
        </div>
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i}
              className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                isStarting ? 'bg-indigo-500' : 'bg-brand-500'
              }`}
              style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Waiting Between Prizes Card ───────────────────────────────────────────────

function WaitingNextPrizeCard({ nextPrizeLabel, nextPrizeNumber }: { nextPrizeLabel: string; nextPrizeNumber: number }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 900);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative mx-auto max-w-sm">
      <div className={`absolute inset-0 rounded-3xl blur-2xl transition-all duration-700 ${
        blink ? 'bg-violet-500/25 scale-105' : 'bg-violet-500/8 scale-100'
      }`} />
      <div className={`relative border-2 rounded-3xl px-10 py-8 flex flex-col items-center gap-4 text-center transition-all duration-700 ${
        blink
          ? 'bg-dark-800 border-violet-400/70 shadow-2xl shadow-violet-500/25'
          : 'bg-dark-800 border-violet-500/25 shadow-lg shadow-violet-500/8'
      }`}>
        <div className={`text-6xl transition-all duration-700 ${blink ? 'scale-110' : 'scale-100'}`}>🏅</div>
        <div className="space-y-2">
          <p className={`font-black text-xl uppercase tracking-wide transition-all duration-700 ${
            blink ? 'text-violet-300' : 'text-violet-500'
          }`}>Up Next</p>
          <p className="text-white font-bold text-base">{nextPrizeLabel}</p>
          <p className="text-dark-300 text-sm">
            Waiting for host to start the {ordinal(nextPrizeNumber)} prize
          </p>
        </div>
        <div className="flex gap-2">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse"
              style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Winner Card ───────────────────────────────────────────────────────────────

function WinnerCard({ pick }: { pick: LiveDrawState['picks'][0] }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto animate-pop-in">
      <div className="bg-gradient-to-b from-amber-500/30 via-brand-500/20 to-dark-800 border-2 border-amber-400/60 rounded-3xl p-8 space-y-5 shadow-2xl shadow-amber-500/20 text-center">
        <div className="text-6xl">🏆</div>
        <p className="text-amber-400 font-bold text-sm uppercase tracking-widest">{pick.prizeLabel}</p>

        {/* Ticket number — big */}
        <div className="text-6xl sm:text-8xl font-black font-mono text-white drop-shadow-[0_0_30px_rgba(249,115,22,0.6)]">
          #{pad(pick.ticketNumber ?? 0)}
        </div>

        {/* Winner name */}
        <div className="border-t border-dark-600 pt-5 space-y-2">
          <p className="text-dark-300 text-xs uppercase tracking-widest">Winner</p>
          <p className="text-3xl sm:text-4xl font-black text-white">{pick.winnerName}</p>
        </div>

        {/* Blinking congratulations */}
        <div className={`rounded-2xl px-6 py-4 border transition-all duration-300 ${
          blink
            ? 'bg-amber-500/20 border-amber-400/60 shadow-lg shadow-amber-500/20'
            : 'bg-amber-500/5 border-amber-400/20'
        }`}>
          <p className={`font-black text-xl transition-all duration-300 ${blink ? 'text-amber-300' : 'text-amber-500'}`}>
            🎉 Congratulations!
          </p>
          <p className="text-amber-400/80 text-sm mt-1">
            You won <span className="text-white font-bold">{pick.prizeLabel}</span>!
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Revealed Winners Board ────────────────────────────────────────────────────

function RevealedBoard({ picks, raffleTitle, drawnAt }: {
  picks: LiveDrawState['picks'];
  raffleTitle?: string;
  drawnAt?: string;
}) {
  const revealed = picks.filter((p) => p.isRevealed);
  if (revealed.length === 0) return null;
  return (
    <div className="w-full max-w-lg space-y-3">
      <div className="flex items-center gap-2 justify-center">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <p className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Prizes Awarded</p>
      </div>
      {(raffleTitle || drawnAt) && (
        <div className="text-center space-y-0.5">
          {raffleTitle && <p className="text-white font-semibold text-sm">{raffleTitle}</p>}
          {drawnAt && <p className="text-dark-400 text-xs">{new Date(drawnAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>}
        </div>
      )}
      {revealed.map((p) => (
        <div key={p.prizeIndex} className="relative overflow-hidden bg-gradient-to-r from-emerald-500/10 via-dark-800 to-dark-800 border border-emerald-500/30 rounded-2xl px-5 py-4 flex items-center gap-4">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-2xl" />
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider">{p.prizeLabel}</p>
            <p className="text-white font-black text-base truncate">{p.winnerName}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-dark-400 text-xs">Ticket</p>
            <p className="text-brand-400 font-black font-mono text-lg">#{pad(p.ticketNumber ?? 0)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LiveDrawPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [state, setState] = useState<LiveDrawState | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const { playTick, playSlowTick, playBlast } = useSoundEngine();

  const handleTick = useCallback((isSlow: boolean) => {
    if (isSlow) playSlowTick(); else playTick();
  }, [playTick, playSlowTick]);

  // Scroll to top and lock body on mount
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Derived display state — all driven by server data
  const [showConfetti, setShowConfetti]   = useState(false);
  const [justRevealedIdx, setJustRevealedIdx] = useState<number | null>(null);
  const [scrambleSlowdown, setScrambleSlowdown] = useState(0);
  const prevRevealedCount = useRef(0);
  const confettiTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);

  const poll = useCallback(async () => {
    try {
      const s = await authApi.getLiveDrawState(eventId);
      setState(s);
    } catch { /* silent */ }
  }, [eventId]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  // Trigger confetti + blast sound when a new reveal happens
  useEffect(() => {
    if (!state) return;
    const revealedCount = state.picks.filter((p) => p.isRevealed).length;
    if (revealedCount > prevRevealedCount.current) {
      prevRevealedCount.current = revealedCount;
      const latest = state.picks.filter((p) => p.isRevealed).sort((a, b) => b.prizeIndex - a.prizeIndex)[0];
      if (latest) {
        setJustRevealedIdx(latest.prizeIndex);
        setShowConfetti(true);
        playBlast();
        if (confettiTimer.current) clearTimeout(confettiTimer.current);
        confettiTimer.current = setTimeout(() => setShowConfetti(false), 6000);
      }
    }
  }, [state, playBlast]);

  if (!state) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  const totalTickets = state.raffle?.soldTickets ?? 500;
  const allRevealed  = state.picks.filter((p) => p.isRevealed);

  // Scramble state derived from server
  const scrambleActive = (() => {
    if (!state.scrambleStartedAt || !state.scrambleDurationSec) return false;
    const elapsed = (Date.now() - new Date(state.scrambleStartedAt).getTime()) / 1000;
    return elapsed < state.scrambleDurationSec;
  })();

  // Current active prize = first not yet picked
  const activePrizeIdx = state.prizes.findIndex((_, i) => !state.picks.find((p) => p.prizeIndex === i));
  // Pick awaiting reveal (picked but not yet revealed)
  const activePick = state.picks.find((p) => !p.isRevealed) ?? null;
  const currentPrize = activePick
    ? state.prizes[activePick.prizeIndex]
    : activePrizeIdx >= 0 ? state.prizes[activePrizeIdx] : null;

  // The pick that was just revealed (for the winner card)
  const justRevealedPick = justRevealedIdx !== null
    ? state.picks.find((p) => p.prizeIndex === justRevealedIdx && p.isRevealed) ?? null
    : null;

  const isAllDone = state.status === 'COMPLETED' ||
    (state.prizes.length > 0 && allRevealed.length === state.prizes.length);

  // Detect whether the current scrambleStartedAt belongs to the active prize.
  // It does NOT if the last reveal happened AFTER scrambleStartedAt.
  const lastRevealedAt = allRevealed.length > 0
    ? Math.max(...state.picks.filter((p) => p.isRevealed && p.revealedAt).map((p) => new Date(p.revealedAt!).getTime()))
    : 0;
  const scrambleBelongsToCurrentPrize = state.scrambleStartedAt
    ? new Date(state.scrambleStartedAt).getTime() > lastRevealedAt
    : false;

  // Between prizes: prev prize revealed, scramble not yet started for next prize
  const isBetweenPrizes = state.status === 'LIVE'
    && !activePick
    && activePrizeIdx > 0
    && !scrambleBelongsToCurrentPrize
    && !justRevealedPick;


  return (
    <div className="fixed inset-0 bg-dark-900 flex flex-col lg:flex-row overflow-hidden" style={{ zIndex: 9999 }}>
      {showConfetti && <Confetti />}

      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-500/5 blur-3xl" />
      </div>

      {/* ── MAIN: Draw Stage ── */}
      <div className="flex-1 flex flex-col overflow-y-auto overscroll-contain">
        {/* Top bar — mobile only */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b border-dark-800 lg:hidden flex-shrink-0"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white font-bold text-sm truncate">{state.raffleTitle}</span>
          </div>
          <button
            onClick={() => setLogOpen(v => !v)}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full touch-manipulation"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Log
          </button>
        </div>

        {/* Draw content — centered */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 gap-6 z-10">

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold mb-4">
              <Radio className="w-4 h-4 animate-pulse" /> LIVE DRAW
            </div>
            <h1 className="text-2xl sm:text-5xl font-black text-white">{state.raffleTitle}</h1>
            <p className="text-dark-200 mt-2 text-sm">
              {state.prizes.length} prize{state.prizes.length !== 1 ? 's' : ''} · Watch live
            </p>
          </div>

          {/* Prize progress pills */}
          {state.prizes.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2">
              {state.prizes.map((prize, i) => {
                const pick = state.picks.find((p) => p.prizeIndex === i);
                const isRevealed = pick?.isRevealed;
                const isPicked   = !!pick && !isRevealed;
                const isActive   = i === activePrizeIdx;
                return (
                  <div key={i} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    isRevealed ? 'bg-green-500/15 border-green-500/40 text-green-400'
                    : isPicked  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : isActive  ? 'bg-brand-500/20 border-brand-500/60 text-brand-300 animate-pulse'
                                : 'bg-dark-700 border-dark-600 text-dark-400'
                  }`}>
                    {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '⏳'} {prize.label}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── NOT LIVE YET ── */}
          {state.status !== 'LIVE' && state.status !== 'COMPLETED' && (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-2xl bg-dark-700 border border-dark-600 flex items-center justify-center mx-auto">
                <Ticket className="w-10 h-10 text-dark-300" />
              </div>
              <p className="text-dark-200 text-lg">Waiting for the draw to start…</p>
              <p className="text-dark-400 text-sm">The host will begin shortly. Stay tuned!</p>
            </div>
          )}

          {/* ── LIVE: Scrambling ── */}
          {state.status === 'LIVE' && scrambleActive && (
            <div className="w-full max-w-2xl space-y-5">
              <div className="text-center space-y-1">
                <p className="text-brand-400 font-bold text-xl animate-pulse">🎲 Shuffling all tickets…</p>
                {currentPrize && <p className="text-white font-semibold">Drawing for: {currentPrize.label}</p>}
              </div>
              <ScrambleCountdown startedAt={state.scrambleStartedAt!} durationSec={state.scrambleDurationSec!} onSlowdown={setScrambleSlowdown} />
              <ScrambleGrid ticketCount={totalTickets} running={true} slowdown={scrambleSlowdown} onTick={handleTick} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Between prizes ── */}
          {isBetweenPrizes && (
            <div className="w-full max-w-lg text-center space-y-6">
              <WaitingNextPrizeCard nextPrizeLabel={state.prizes[activePrizeIdx]?.label ?? `Prize ${activePrizeIdx + 1}`} nextPrizeNumber={activePrizeIdx + 1} />
              <ScrambleGrid ticketCount={totalTickets} running={false} slowdown={0} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Scramble done, waiting for pick ── */}
          {state.status === 'LIVE' && !scrambleActive && !activePick && activePrizeIdx >= 0 && scrambleBelongsToCurrentPrize && !isBetweenPrizes && (
            <div className="w-full max-w-lg text-center space-y-6">
              <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{currentPrize?.label}</p>
              <WaitingForPickCard status="scrambled" />
              <ScrambleGrid ticketCount={totalTickets} running={false} slowdown={0} />
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── LIVE: Winner picked, waiting for reveal ── */}
          {state.status === 'LIVE' && activePick && !activePick.isRevealed && (
            <div className="w-full max-w-lg text-center space-y-6">
              <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{currentPrize?.label}</p>
              <div className="flex flex-col items-center gap-6 animate-pop-in" style={{ animationDuration: '0.8s' }}>
                <div className="relative">
                  <div className="absolute inset-0 rounded-3xl bg-amber-500/20 blur-2xl scale-110" />
                  <div className="relative bg-dark-800 border-2 border-amber-500/60 rounded-3xl px-8 py-8 flex flex-col items-center gap-5 shadow-2xl shadow-amber-500/20">
                    <div className="text-7xl select-none animate-bounce" style={{ animationDuration: '1.2s' }}>✋</div>
                    <div className="space-y-1 text-center">
                      <p className="text-amber-300 font-black text-2xl uppercase tracking-wide">Ticket Picked!</p>
                      <p className="text-dark-300 text-sm">A winning ticket has been selected</p>
                    </div>
                    <div className="bg-dark-700 border-2 border-amber-500/40 rounded-2xl px-8 py-4">
                      <span className="text-5xl font-black font-mono text-dark-500 tracking-widest select-none">#?????</span>
                    </div>
                    <div className="flex gap-2">
                      {[0,1,2,3,4].map((i) => (
                        <div key={i} className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                    <p className="text-amber-400/70 text-xs uppercase tracking-widest">Waiting for host to reveal…</p>
                  </div>
                </div>
              </div>
              {allRevealed.length > 0 && <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} />}
            </div>
          )}

          {/* ── Winner just revealed ── */}
          {justRevealedPick && (
            <div className="w-full space-y-6">
              <WinnerCard pick={justRevealedPick} />
              {allRevealed.length > 1 && (
                <RevealedBoard picks={state.picks.filter((p) => p.prizeIndex !== justRevealedPick.prizeIndex)} raffleTitle={state.raffleTitle} />
              )}
              {justRevealedPick.prizeIndex + 1 < state.prizes.length && !isAllDone && (
                <p className="text-dark-400 text-sm text-center animate-pulse">⏳ Next up: {state.prizes[justRevealedPick.prizeIndex + 1]?.label}</p>
              )}
            </div>
          )}

          {/* ── ALL DONE ── */}
          {isAllDone && !justRevealedPick && (
            <div className="w-full max-w-lg text-center space-y-6">
              <div className="text-6xl">🎊</div>
              <h2 className="text-4xl font-black text-white">Draw Complete!</h2>
              <p className="text-dark-200">All prizes have been awarded. Congratulations to all winners!</p>
              <RevealedBoard picks={state.picks} raffleTitle={state.raffleTitle} drawnAt={new Date().toISOString()} />
            </div>
          )}

          {/* Waiting for first action after going live */}
          {state.status === 'LIVE' && !scrambleActive && activePrizeIdx === 0 && !activePick && !scrambleBelongsToCurrentPrize && (
            <div className="w-full max-w-lg text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold">
                <Radio className="w-4 h-4 animate-pulse" /> Draw is LIVE
              </div>
              <WaitingForPickCard status="starting" />
            </div>
          )}
        </div>
      </div>

      {/* ── DESKTOP: Activity Log sidebar ── */}
      <div className="hidden lg:flex w-80 xl:w-96 bg-dark-900 border-l border-dark-700 flex-col h-full">
        <ActivityLog eventId={eventId} />
      </div>

      {/* ── MOBILE: Activity Log bottom drawer ── */}
      {logOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end" onClick={() => setLogOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative bg-dark-900 border-t border-dark-700 rounded-t-3xl flex flex-col"
            style={{ maxHeight: '70vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="flex items-center justify-between px-4 py-3 flex-shrink-0">
              <div className="w-10 h-1 rounded-full bg-dark-600 mx-auto" />
            </div>
            <div className="flex-1 min-h-0">
              <ActivityLog eventId={eventId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
