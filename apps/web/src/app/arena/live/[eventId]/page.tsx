'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { authApi, type LiveDrawState, type ActivityLogEntry } from '@/lib/auth/api';
import { Trophy, Ticket, Radio, Loader2, CheckCircle2, ShieldCheck, Camera, UserCheck, Play, Eye, Flag, Clock } from 'lucide-react';

function randomTicketNum(max: number) { return Math.floor(Math.random() * max) + 1; }
function pad(n: number) { return String(n).padStart(4, '0'); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ── Activity Log ──────────────────────────────────────────────────────────────

const LOG_ICONS: Record<string, React.ReactNode> = {
  EVENT_CREATED:      <Flag className="w-3.5 h-3.5 text-blue-400" />,
  SNAPSHOT_TAKEN:     <Camera className="w-3.5 h-3.5 text-indigo-400" />,
  WITNESS_ADDED:      <UserCheck className="w-3.5 h-3.5 text-violet-400" />,
  WITNESS_APPROVED:   <UserCheck className="w-3.5 h-3.5 text-emerald-400" />,
  LEGAL_AUTH_RECORDED:<ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
  DRAW_STARTED:       <Radio className="w-3.5 h-3.5 text-red-400" />,
  TICKET_PICKED:      <Play className="w-3.5 h-3.5 text-brand-400" />,
  WINNER_REVEALED:    <Eye className="w-3.5 h-3.5 text-amber-400" />,
  DRAW_COMPLETED:     <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
};

function ActivityLog({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [newSeqs, setNewSeqs] = useState<Set<number>>(new Set());
  const prevLen = useRef(0);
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

  useEffect(() => {
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [poll]);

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
          <div
            key={e.seq}
            className={`rounded-xl border px-3 py-2.5 space-y-1.5 transition-all duration-500 ${
              newSeqs.has(e.seq)
                ? 'border-brand-500/60 bg-brand-500/10 shadow-lg shadow-brand-500/10'
                : 'border-dark-700 bg-dark-800/60'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="flex-shrink-0">{LOG_ICONS[e.type] ?? <Clock className="w-3.5 h-3.5 text-dark-400" />}</span>
              <span className="text-white text-xs font-semibold leading-tight flex-1">{e.label}</span>
              <span className="text-dark-500 text-xs font-mono flex-shrink-0">{fmtTime(e.at)}</span>
            </div>
            <p className="text-dark-300 text-xs leading-relaxed pl-5">{e.detail}</p>
            {e.proof && (
              <div className="pl-5">
                <p className="text-dark-500 text-xs font-mono break-all leading-tight">
                  🔐 {e.proof.length > 40 ? `${e.proof.slice(0, 20)}…${e.proof.slice(-12)}` : e.proof}
                </p>
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="px-3 py-2 border-t border-dark-700 flex-shrink-0">
        <p className="text-dark-500 text-xs text-center">
          Every admin action is recorded here in real-time
        </p>
      </div>
    </div>
  );
}

// ── Scramble Grid ─────────────────────────────────────────────────────────────

function ScrambleGrid({ ticketCount }: { ticketCount: number }) {
  const display = Math.min(ticketCount, 80);
  const [nums, setNums] = useState<number[]>(() => Array.from({ length: display }, (_, i) => i + 1));
  const [flash, setFlash] = useState<Set<number>>(new Set());

  useEffect(() => {
    const id = setInterval(() => {
      setNums((prev) => {
        const next = [...prev];
        const swapped = new Set<number>();
        for (let k = 0; k < 4; k++) {
          const i = Math.floor(Math.random() * next.length);
          const j = Math.floor(Math.random() * next.length);
          swapped.add(i); swapped.add(j);
          [next[i], next[j]] = [next[j], next[i]];
        }
        setFlash(swapped);
        return next;
      });
    }, 500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5">
      {nums.map((n, i) => (
        <div key={i} className={`rounded-lg text-center py-2 text-xs font-mono font-bold transition-all duration-300 ${
          flash.has(i)
            ? 'bg-brand-500 text-white scale-110 shadow-lg shadow-brand-500/40'
            : 'bg-dark-700 text-dark-300 border border-dark-600'
        }`}>
          {pad(n)}
        </div>
      ))}
    </div>
  );
}

// ── Slot Machine Trail ────────────────────────────────────────────────────────

function SlotTrail({ finalNumber, onDone }: { finalNumber: number; onDone: () => void }) {
  const [displayed, setDisplayed] = useState(randomTicketNum(9999));
  const [speed, setSpeed]         = useState(120);
  const [done, setDone]           = useState(false);
  const iterations                = useRef(0);

  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => {
      iterations.current += 1;
      const progress = iterations.current / 50;
      setSpeed(120 + Math.pow(progress, 2) * 1680);
      if (iterations.current >= 50) {
        setDisplayed(finalNumber);
        setDone(true);
        setTimeout(onDone, 1200);
      } else {
        setDisplayed(randomTicketNum(9999));
      }
    }, speed);
    return () => clearTimeout(id);
  }, [displayed, done, finalNumber, onDone, speed]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={`text-7xl sm:text-9xl font-black font-mono tracking-widest transition-all duration-150 ${
        done ? 'text-brand-400 scale-110 drop-shadow-[0_0_40px_rgba(249,115,22,0.8)]' : 'text-white'
      }`}>
        #{pad(displayed)}
      </div>
      {!done && (
        <div className="flex gap-1">
          {[0,1,2,3,4].map((i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce"
              style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Confetti ──────────────────────────────────────────────────────────────────

function Confetti() {
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    color: ['#f59e0b', '#6366f1', '#10b981', '#ef4444', '#3b82f6', '#ec4899'][i % 6],
    size: `${6 + Math.random() * 8}px`,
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

// ── Revealed Winners ──────────────────────────────────────────────────────────

function RevealedWinners({ picks }: { picks: LiveDrawState['picks'] }) {
  const revealed = picks.filter((p) => p.isRevealed);
  if (revealed.length === 0) return null;
  return (
    <div className="w-full space-y-2">
      <p className="text-dark-400 text-xs uppercase tracking-widest text-center mb-2">✅ Prizes Awarded</p>
      {revealed.map((p) => (
        <div key={p.prizeIndex} className="flex items-center gap-3 bg-dark-800 border border-green-500/30 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-dark-300 truncate">{p.prizeLabel}</p>
            <p className="text-white font-bold text-sm truncate">{p.winnerName}</p>
          </div>
          <span className="text-brand-400 font-black font-mono text-sm shrink-0">#{pad(p.ticketNumber ?? 0)}</span>
        </div>
      ))}
    </div>
  );
}

// ── Phase types ───────────────────────────────────────────────────────────────

type Phase = 'waiting' | 'scrambling' | 'pick-popup' | 'slot-trail' | 'hidden' | 'revealing' | 'revealed' | 'all-done';

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LiveDrawPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [state, setState]               = useState<LiveDrawState | null>(null);
  const [phase, setPhase]               = useState<Phase>('waiting');
  const [currentPrizeIdx, setCurrentPrizeIdx] = useState(0);
  const [slotFinalNumber, setSlotFinalNumber] = useState(1);
  const [revealedPick, setRevealedPick] = useState<LiveDrawState['picks'][0] | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const prevPicksLen        = useRef(0);
  const prevRevealedCount   = useRef(0);
  const localPickNumbers    = useRef<Record<number, number>>({});
  const lastRevealedPrizeIdx = useRef(-1);

  const poll = useCallback(async () => {
    try {
      const s = await authApi.getLiveDrawState(eventId);
      s.picks.forEach((p) => {
        if (p.ticketNumber !== null && localPickNumbers.current[p.prizeIndex] === undefined) {
          localPickNumbers.current[p.prizeIndex] = p.ticketNumber;
        }
      });
      setState(s);
    } catch { /* silent */ }
  }, [eventId]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    if (!state) return;

    if (state.status !== 'LIVE' && state.status !== 'COMPLETED') {
      setPhase('waiting');
      return;
    }

    const picks = state.picks;
    const revealedCount = picks.filter((p) => p.isRevealed).length;
    const totalPrizes = state.prizes.length;

    if (revealedCount === totalPrizes && totalPrizes > 0 && phase !== 'all-done') {
      setPhase('all-done');
      return;
    }

    if (picks.length > prevPicksLen.current) {
      const newPick = picks[picks.length - 1];
      setCurrentPrizeIdx(newPick.prizeIndex);
      const num = localPickNumbers.current[newPick.prizeIndex] ?? newPick.ticketNumber ?? 1;
      setSlotFinalNumber(num);
      prevPicksLen.current = picks.length;
      if (phase === 'scrambling' || phase === 'pick-popup') setPhase('slot-trail');
    }

    if (revealedCount > prevRevealedCount.current) {
      prevRevealedCount.current = revealedCount;
      const justRevealed = picks.filter((p) => p.isRevealed).sort((a, b) => b.prizeIndex - a.prizeIndex)[0];
      if (justRevealed && justRevealed.prizeIndex !== lastRevealedPrizeIdx.current) {
        lastRevealedPrizeIdx.current = justRevealed.prizeIndex;
        setRevealedPick(justRevealed);
        setPhase('revealing');
        setShowConfetti(true);
        setTimeout(() => {
          setPhase('revealed');
          setTimeout(() => setShowConfetti(false), 4000);
          setTimeout(() => {
            setState((prev) => {
              if (!prev) return prev;
              if (prev.picks.filter((p) => p.isRevealed).length < prev.prizes.length) {
                setCurrentPrizeIdx(justRevealed.prizeIndex + 1);
                setPhase('scrambling');
              }
              return prev;
            });
          }, 5000);
        }, 800);
      }
    }

    if (state.status === 'LIVE' && phase === 'waiting') setPhase('scrambling');
  }, [state, phase]);

  useEffect(() => {
    if (phase !== 'scrambling') return;
    const id = setTimeout(() => setPhase('pick-popup'), 3000);
    return () => clearTimeout(id);
  }, [phase]);

  if (!state) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  const totalTickets = state.raffle?.soldTickets ?? 500;
  const currentPrize = state.prizes[currentPrizeIdx];
  const allRevealed  = state.picks.filter((p) => p.isRevealed);

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col lg:flex-row relative overflow-hidden">
      {showConfetti && <Confetti />}

      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-500/5 blur-3xl" />
      </div>

      {/* ── LEFT: Main draw stage ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 z-10 lg:min-h-screen">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-semibold mb-4">
            <Radio className="w-4 h-4 animate-pulse" /> LIVE DRAW
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white">{state.raffleTitle}</h1>
          <p className="text-dark-200 mt-2 text-sm">
            {state.prizes.length} prize{state.prizes.length !== 1 ? 's' : ''} · Watch live
          </p>
        </div>

        {/* Prize progress pills */}
        {state.prizes.length > 1 && (
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {state.prizes.map((prize, i) => {
              const pick = state.picks.find((p) => p.prizeIndex === i);
              const isRevealed = pick?.isRevealed;
              const isPicked   = !!pick && !isRevealed;
              const isActive   = i === currentPrizeIdx && !isRevealed;
              return (
                <div key={i} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  isRevealed ? 'bg-green-500/15 border-green-500/40 text-green-400'
                  : isPicked  ? 'bg-brand-500/15 border-brand-500/40 text-brand-400'
                  : isActive  ? 'bg-brand-500/20 border-brand-500/60 text-brand-300 animate-pulse'
                              : 'bg-dark-700 border-dark-600 text-dark-400'
                }`}>
                  {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '⏳'} {prize.label}
                </div>
              );
            })}
          </div>
        )}

        {/* ── WAITING ── */}
        {phase === 'waiting' && (
          <div className="text-center space-y-4">
            <div className="w-20 h-20 rounded-2xl bg-dark-700 border border-dark-600 flex items-center justify-center mx-auto">
              <Ticket className="w-10 h-10 text-dark-300" />
            </div>
            <p className="text-dark-200 text-lg">Waiting for the draw to start…</p>
            <p className="text-dark-400 text-sm">The host will begin shortly. Stay tuned!</p>
          </div>
        )}

        {/* ── SCRAMBLING ── */}
        {phase === 'scrambling' && (
          <div className="w-full max-w-2xl space-y-6">
            <div className="text-center">
              <p className="text-brand-400 font-bold text-xl animate-pulse">🎲 Shuffling all tickets…</p>
              {currentPrize && <p className="text-white font-semibold mt-1">Next: {currentPrize.label}</p>}
            </div>
            <ScrambleGrid ticketCount={totalTickets} />
            {allRevealed.length > 0 && <RevealedWinners picks={state.picks} />}
          </div>
        )}

        {/* ── PICK POPUP ── */}
        {phase === 'pick-popup' && (
          <div className="w-full max-w-2xl space-y-6">
            <ScrambleGrid ticketCount={totalTickets} />
            <div className="fixed inset-0 flex items-center justify-center z-20 bg-black/60 backdrop-blur-sm">
              <div className="bg-dark-800 border-2 border-brand-500/60 rounded-3xl p-10 text-center shadow-2xl shadow-brand-500/20 animate-pop-in max-w-sm mx-4">
                <div className="text-6xl mb-4">🎟️</div>
                <p className="text-brand-400 text-sm font-bold uppercase tracking-widest mb-2">{currentPrize?.label ?? 'Prize'}</p>
                <h2 className="text-3xl font-black text-white mb-2">Pick a Ticket!</h2>
                <p className="text-dark-200 text-sm">The system is selecting a winner…</p>
                <div className="mt-6 flex justify-center gap-1">
                  {[0,1,2].map((i) => (
                    <div key={i} className="w-2 h-2 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── SLOT TRAIL ── */}
        {phase === 'slot-trail' && (
          <div className="w-full max-w-2xl space-y-8 text-center">
            <p className="text-brand-400 font-bold text-lg uppercase tracking-widest animate-pulse">{currentPrize?.label ?? 'Prize'}</p>
            <SlotTrail finalNumber={slotFinalNumber} onDone={() => setPhase('hidden')} />
            <p className="text-dark-300 text-sm">Selecting winner…</p>
            {allRevealed.length > 0 && <RevealedWinners picks={state.picks} />}
          </div>
        )}

        {/* ── HIDDEN ── */}
        {phase === 'hidden' && (
          <div className="w-full max-w-lg text-center space-y-6">
            <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{currentPrize?.label ?? 'Prize'}</p>
            <div className="bg-dark-800 border-2 border-brand-500/40 rounded-3xl p-10 space-y-4">
              <div className="text-7xl font-black font-mono text-dark-600 tracking-widest select-none">#????</div>
              <p className="text-dark-300 text-sm">Winner selected — waiting for reveal…</p>
              <div className="flex justify-center gap-1 mt-2">
                {[0,1,2,3].map((i) => (
                  <div key={i} className="w-2 h-2 rounded-full bg-brand-500/50 animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
            {allRevealed.length > 0 && <RevealedWinners picks={state.picks} />}
          </div>
        )}

        {/* ── REVEALING ── */}
        {phase === 'revealing' && revealedPick && (
          <div className="w-full max-w-lg text-center space-y-6 animate-pop-in">
            <p className="text-brand-400 font-bold text-lg uppercase tracking-widest">{revealedPick.prizeLabel}</p>
            <div className="text-8xl font-black font-mono text-brand-400 tracking-widest">
              #{pad(revealedPick.ticketNumber ?? 0)}
            </div>
          </div>
        )}

        {/* ── REVEALED ── */}
        {phase === 'revealed' && revealedPick && (
          <div className="w-full max-w-lg text-center space-y-6">
            <div className="bg-gradient-to-b from-brand-500/20 to-dark-800 border-2 border-brand-500/50 rounded-3xl p-8 space-y-5 animate-pop-in shadow-2xl shadow-brand-500/20">
              <div className="text-5xl">🏆</div>
              <p className="text-brand-400 font-bold text-sm uppercase tracking-widest">{revealedPick.prizeLabel}</p>
              <div className="text-6xl sm:text-8xl font-black font-mono text-white">
                #{pad(revealedPick.ticketNumber ?? 0)}
              </div>
              <div className="border-t border-dark-600 pt-4 space-y-1">
                <p className="text-dark-300 text-xs uppercase tracking-widest">Winner</p>
                <p className="text-2xl font-black text-white">{revealedPick.winnerName}</p>
              </div>
              <div className="bg-brand-500/10 border border-brand-500/30 rounded-xl px-4 py-3">
                <p className="text-brand-300 font-bold text-sm">🎉 Congratulations!</p>
              </div>
            </div>
            {allRevealed.length > 1 && (
              <RevealedWinners picks={state.picks.filter((p) => p.prizeIndex !== revealedPick.prizeIndex)} />
            )}
            {revealedPick.prizeIndex + 1 < state.prizes.length && (
              <p className="text-dark-400 text-sm animate-pulse">
                ⏳ Next up: {state.prizes[revealedPick.prizeIndex + 1]?.label}
              </p>
            )}
          </div>
        )}

        {/* ── ALL DONE ── */}
        {phase === 'all-done' && (
          <div className="w-full max-w-lg text-center space-y-6">
            <div className="text-6xl">🎊</div>
            <h2 className="text-4xl font-black text-white">Draw Complete!</h2>
            <p className="text-dark-200">All prizes have been awarded. Congratulations to all winners!</p>
            <div className="space-y-2">
              {allRevealed.map((p) => (
                <div key={p.prizeIndex} className="flex items-center justify-between bg-dark-800 border border-brand-500/20 rounded-xl px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    <div className="text-left">
                      <p className="text-xs text-dark-300">{p.prizeLabel}</p>
                      <p className="text-white font-bold">{p.winnerName}</p>
                    </div>
                  </div>
                  <span className="text-brand-400 font-black font-mono text-lg">#{pad(p.ticketNumber ?? 0)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT: Activity Log panel ── */}
      <div className="w-full lg:w-80 xl:w-96 bg-dark-900 border-t lg:border-t-0 lg:border-l border-dark-700 flex flex-col lg:h-screen lg:sticky lg:top-0 z-10" style={{ maxHeight: '100vh' }}>
        <ActivityLog eventId={eventId} />
      </div>
    </div>
  );
}
