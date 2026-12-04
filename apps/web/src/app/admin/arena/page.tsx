'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, ChevronDown, ChevronUp, Plus, X, Trash2,
  FlaskConical, ExternalLink, Beaker, Eye, Volume2, VolumeX,
} from 'lucide-react';
import Link from 'next/link';
import { adminApi, type AdminDrawEvent, type AdminDrawSnapshot, type AdminWitness, type AdminWinnerClaim } from '@/lib/auth/admin-api';
import { isSoundEnabled, setSoundEnabled } from '@/hooks/useSoundEngine';

type Section = 'events' | 'claims';

const EVENT_STATUS_STYLE: Record<string, string> = {
  SCHEDULED: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  LIVE:      'bg-red-500/20 text-red-300 border-red-500/40',
  COMPLETED: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  CANCELLED: 'bg-gray-500/20 text-gray-400 border-gray-500/40',
};

/* ── Shared style tokens ─────────────────────────────────────────── */
const inp = 'w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3.5 text-white text-base placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500';
const btnPrimary = 'w-full flex items-center justify-center gap-2 bg-indigo-600 active:bg-indigo-700 active:scale-[0.97] text-white font-bold py-4 rounded-2xl transition-all disabled:opacity-40 text-base touch-manipulation min-h-[56px] shadow-lg shadow-indigo-600/25';
const btnDanger  = 'w-full flex items-center justify-center gap-2 bg-red-500 active:bg-red-600 active:scale-[0.97] text-white font-bold py-4 rounded-2xl transition-all disabled:opacity-40 text-base touch-manipulation min-h-[56px] shadow-lg shadow-red-500/25';
const btnSuccess = 'w-full flex items-center justify-center gap-2 bg-emerald-600 active:bg-emerald-700 active:scale-[0.97] text-white font-bold py-4 rounded-2xl transition-all disabled:opacity-40 text-base touch-manipulation min-h-[56px] shadow-lg shadow-emerald-600/25';
const btnAmber   = 'w-full flex items-center justify-center gap-2 bg-amber-500 active:bg-amber-600 active:scale-[0.97] text-black font-bold py-4 rounded-2xl transition-all disabled:opacity-40 text-base touch-manipulation min-h-[56px] shadow-lg shadow-amber-500/25';
const card = 'bg-white/5 border border-white/10 rounded-2xl overflow-hidden';
const sectionLabel = 'text-[11px] font-bold text-gray-500 uppercase tracking-widest px-1 mb-2';

/* ── Activity Log ────────────────────────────────────────────────── */
function AdminActivityLog({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<Array<{ seq: number; at: string; type: string; label: string; detail: string; proof: string | null }>>([]);
  const prevLen = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);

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

  const ICONS: Record<string, string> = {
    EVENT_CREATED: '📋', SNAPSHOT_TAKEN: '📸', WITNESS_ADDED: '👤',
    WITNESS_APPROVED: '✅', LEGAL_AUTH_RECORDED: '🛡️', DRAW_STARTED: '🔴',
    TICKET_PICKED: '🎯', WINNER_REVEALED: '👁️', DRAW_COMPLETED: '🏁',
  };

  return (
    <div className={card}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-white/5">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        <span className="text-sm font-bold text-white">Transparency Log</span>
        <span className="ml-auto text-xs text-gray-500 bg-black/30 px-2 py-0.5 rounded-full border border-white/10">{entries.length}</span>
      </div>
      <div className="max-h-48 overflow-y-auto p-3 space-y-2">
        {entries.length === 0 && <p className="text-gray-600 text-sm text-center py-5">No actions yet</p>}
        {entries.map((e) => (
          <div key={e.seq} className="rounded-xl bg-black/30 border border-white/8 px-3 py-2.5 space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-sm">{ICONS[e.type] ?? '•'}</span>
              <span className="text-white text-xs font-semibold flex-1 leading-tight">{e.label}</span>
              <span className="text-gray-600 text-[10px] font-mono flex-shrink-0">{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
            <p className="text-gray-500 text-[11px] pl-6 leading-relaxed">{e.detail}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

/* ── Live Draw Controls ───────────────────────────────────────────── */
function LiveDrawControls({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [busy, setBusy]               = useState('');
  const [err, setErr]                 = useState('');
  const [scrambleSec, setScrambleSec] = useState(30);
  const [now, setNow]                 = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const ev = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }> };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number | null; revealedAt?: string }>;
    scrambleStartedAt?: string;
    scrambleDurationSec?: number;
  };

  const prizes: Array<{ label: string }> = ev.raffle?.prizes?.length ? ev.raffle.prizes : [{ label: 'Grand Prize' }];
  const picks = ev.liveDrawPicks ?? [];
  const allRevealed = prizes.length > 0 && picks.filter((p) => p.isRevealed).length === prizes.length;

  const scrambleStartedAt   = ev.scrambleStartedAt ?? null;
  const scrambleDurationSec = ev.scrambleDurationSec ?? null;
  const scrambleActive = scrambleStartedAt && scrambleDurationSec
    ? (now - new Date(scrambleStartedAt).getTime()) / 1000 < scrambleDurationSec
    : false;
  const scrambleRemaining = scrambleStartedAt && scrambleDurationSec
    ? Math.max(0, scrambleDurationSec - (now - new Date(scrambleStartedAt).getTime()) / 1000)
    : 0;

  const pendingRevealPick = picks.find((p) => !p.isRevealed);

  const activePickIdx = (() => {
    if (pendingRevealPick) return -1;
    for (let i = 0; i < prizes.length; i++) {
      const pick = picks.find((p) => p.prizeIndex === i);
      if (!pick) {
        const prevOk = prizes.slice(0, i).every((_, j) =>
          picks.find((p) => p.prizeIndex === j)?.isRevealed === true
        );
        return prevOk ? i : -1;
      }
    }
    return -1;
  })();

  const activePrizeIdx = pendingRevealPick ? pendingRevealPick.prizeIndex : activePickIdx;

  const lastRevealedAt = picks
    .filter((p) => p.isRevealed)
    .reduce((max, p) => {
      const t = p.revealedAt;
      return t ? Math.max(max, new Date(t).getTime()) : max;
    }, 0);
  const scrambleWasStarted =
    !!scrambleStartedAt &&
    activePickIdx >= 0 &&
    !picks.find((p) => p.prizeIndex === activePickIdx) &&
    new Date(scrambleStartedAt).getTime() > lastRevealedAt;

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

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  return (
    <div className="space-y-3">

      {/* LIVE header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-sm font-bold text-white">Live Controls</span>
        </div>
        <Link href={`/arena/live/${event.id}`} target="_blank"
          className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 rounded-xl active:bg-emerald-500/25 touch-manipulation">
          <ExternalLink className="w-3.5 h-3.5" /> View Arena
        </Link>
      </div>

      {/* Prize pills */}
      <div className="flex flex-wrap gap-1.5">
        {prizes.map((prize, idx) => {
          const pick       = picks.find((p) => p.prizeIndex === idx);
          const isRevealed = pick?.isRevealed ?? false;
          const isPicked   = !!pick && !isRevealed;
          const isActive   = idx === activePrizeIdx;
          return (
            <span key={idx} className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isRevealed ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : isPicked  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
              : isActive  ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300 animate-pulse'
                          : 'bg-white/5 border-white/10 text-gray-600'
            }`}>
              {isRevealed ? '✅' : isPicked ? '🎯' : isActive ? '🎲' : '🔒'} {prize.label}
            </span>
          );
        })}
      </div>

      {/* Active prize card */}
      {(activePrizeIdx >= 0 || !!pendingRevealPick) && (
        <div className="rounded-2xl overflow-hidden border border-indigo-500/20 bg-indigo-500/5">
          {/* card header */}
          <div className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500/10 border-b border-indigo-500/15">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Now Drawing</span>
            <span className="text-white font-bold text-xs ml-1">
              {prizes[activePrizeIdx >= 0 ? activePrizeIdx : pendingRevealPick!.prizeIndex]?.label}
            </span>
          </div>
          <div className="p-4 space-y-3">

            {/* Scramble */}
            {!pendingRevealPick && activePickIdx >= 0 && (
              <>
                <div className="space-y-2">
                  <p className={sectionLabel}>Scramble duration</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 20, 30, 60].map((s) => (
                      <button key={s} onClick={() => setScrambleSec(s)}
                        className={`py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 touch-manipulation ${
                          scrambleSec === s
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/30'
                            : 'bg-black/30 border-white/10 text-gray-400 active:bg-white/10'
                        }`}>{s}s</button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => act('scramble', () => adminApi.startScramble(event.id, scrambleSec))}
                  disabled={!!busy || !!scrambleActive}
                  className={btnPrimary}
                >
                  {busy === 'scramble' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                  {scrambleActive ? `🎲 Spinning… ${scrambleRemaining.toFixed(1)}s` : '▶ Spin the Wheel'}
                </button>
                {scrambleActive && (
                  <p className="text-xs text-indigo-300 text-center animate-pulse">
                    Wheel spinning — winner will be auto-selected when it stops
                  </p>
                )}
              </>
            )}

            {/* Auto-pick fires when scramble ends — Reveal card shown */}
            {pendingRevealPick && !pendingRevealPick.isRevealed && (
              <div className="space-y-3">
                {/* Winning ticket number — visible to admin */}
                <div className="rounded-2xl px-4 py-3 text-center"
                  style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.25)' }}>
                  <p className="text-amber-400/70 text-[10px] font-bold uppercase tracking-widest mb-1">Wheel landed on</p>
                  <p className="text-white font-black font-mono text-3xl">
                    #{String(pendingRevealPick.ticketNumber ?? 0).padStart(4, '0')}
                  </p>
                  <p className="text-amber-400/60 text-xs mt-1">Public screen shows the mystery card — tap Reveal to show the winner</p>
                </div>

                <button
                  onClick={() => act(`reveal-${pendingRevealPick.prizeIndex}`, () => adminApi.revealPrize(event.id, pendingRevealPick.prizeIndex))}
                  disabled={!!busy}
                  className="w-full flex items-center justify-center gap-2 py-5 rounded-2xl font-black text-lg text-white transition-all active:scale-[0.97] touch-manipulation min-h-[64px] shadow-2xl"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                    boxShadow: '0 0 32px rgba(245,158,11,0.5), 0 8px 24px rgba(249,115,22,0.3)',
                    animation: 'pulse 1.5s ease-in-out infinite',
                  }}
                >
                  {busy === `reveal-${pendingRevealPick.prizeIndex}`
                    ? <Loader2 className="w-6 h-6 animate-spin" />
                    : <Eye className="w-6 h-6" />}
                  🏆 Reveal the Winner!
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Finalize */}
      {allRevealed && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 text-center">All prizes revealed — finalize to close & notify winners.</p>
          <button
            onClick={() => { if (!confirm('Finalize and close the raffle? This is irreversible.')) return; act('finalize', () => adminApi.executeDraw(event.id)); }}
            disabled={!!busy}
            className={btnSuccess}
          >
            {busy === 'finalize' ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
            Finalize & Close Raffle
          </button>
        </div>
      )}

      <AdminActivityLog eventId={event.id} />

      {err && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-3">{err}</p>}
    </div>
  );
}

/* ── Gate Status ─────────────────────────────────────────────────── */
function GateStatus({ event }: { event: AdminDrawEvent }) {
  const hasMechanic = !!event.mechanic;
  const hasWitness  = (event.witnesses ?? []).some((w) => w.status === 'APPROVED');
  const hasSnapshot = (event._count?.snapshots ?? 0) > 0;
  const allGreen    = hasMechanic && hasWitness && hasSnapshot;

  return (
    <div className={`rounded-2xl p-4 border space-y-2.5 ${allGreen ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-amber-500/25 bg-amber-500/5'}`}>
      <p className={`font-bold text-sm ${allGreen ? 'text-emerald-400' : 'text-amber-400'}`}>
        {allGreen ? '✅ All gates passed — ready to go live' : '⚠️ Complete all gates before going live'}
      </p>
      {[
        { label: 'Legal authorization recorded', ok: hasMechanic },
        { label: 'At least one approved witness', ok: hasWitness },
        { label: 'Ticket pool snapshot taken',    ok: hasSnapshot },
      ].map(({ label, ok }) => (
        <div key={label} className={`flex items-center gap-2.5 text-sm ${ok ? 'text-emerald-400' : 'text-amber-400/70'}`}>
          {ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
          {label}
        </div>
      ))}
    </div>
  );
}

/* ── Event Panel ─────────────────────────────────────────────────── */
function EventPanel({ event, open, setOpen, onRefresh }: {
  event: AdminDrawEvent;
  open: boolean;
  setOpen: (v: boolean) => void;
  onRefresh: () => void;
}) {
  const [busy, setBusy]         = useState('');
  const [err, setErr]           = useState('');
  const [wName, setWName]       = useState('');
  const [wRole, setWRole]       = useState('');
  const [authRef, setAuthRef]   = useState('');
  const [mechDesc, setMechDesc] = useState('');

  const evData = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }> };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number; winnerName?: string }>;
  };
  const eventPrizes: Array<{ label: string }> = evData.raffle?.prizes?.length ? evData.raffle.prizes : [{ label: 'Grand Prize' }];
  const eventPicks = evData.liveDrawPicks ?? [];

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  async function handleDelete() {
    if (!confirm(`Delete draw event "${event.title}"? This cannot be undone.`)) return;
    act('delete', () => adminApi.deleteDrawEvent(event.id));
  }

  const isLive = event.status === 'LIVE';

  return (
    <div className={`rounded-2xl overflow-hidden border ${isLive ? 'border-red-500/40 shadow-lg shadow-red-500/10' : 'border-white/10'} bg-white/5`}>

      {/* Accordion header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-4 active:bg-white/5 transition-colors text-left touch-manipulation select-none"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isLive && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />}
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border flex-shrink-0 ${EVENT_STATUS_STYLE[event.status] ?? 'bg-gray-500/20 text-gray-400 border-gray-500/40'}`}>
            {event.status}
          </span>
          <span className="font-bold text-white truncate text-sm">{event.title}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          {event.status !== 'COMPLETED' && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDelete(); }}
              disabled={!!busy}
              className="p-2.5 rounded-xl text-gray-600 active:text-red-400 active:bg-red-500/10 transition-colors disabled:opacity-40 touch-manipulation"
            >
              {busy === 'delete' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          )}
          {open ? <ChevronUp className="w-5 h-5 text-gray-600" /> : <ChevronDown className="w-5 h-5 text-gray-600" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-white/10 px-4 pb-6 space-y-5">

          {/* ── Phase 1: Pre-Draw Compliance ── */}
          <div className="pt-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-black flex-shrink-0">1</span>
              <p className="text-sm font-bold text-white">Pre-Draw Compliance</p>
            </div>

            <GateStatus event={event} />

            {/* Snapshot */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2.5">
                <p className={sectionLabel}><Camera className="w-3.5 h-3.5 inline mr-1 text-indigo-400" />Ticket Pool Snapshot</p>
                {(event.snapshots ?? []).length > 0 ? (
                  <div className="space-y-1.5">
                    {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                      <div key={s.id} className="text-xs font-mono bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 break-all">
                        <span className="text-emerald-400 font-bold">{s.ticketCount} tickets</span>
                        <span className="text-gray-600"> · {s.participantCount} participants · {s.ticketPoolHash.slice(0, 12)}…</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-gray-600 text-xs">No snapshot taken yet.</p>}
                <button onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))} disabled={!!busy}
                  className="w-full flex items-center justify-center gap-2 text-sm font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-4 py-3.5 rounded-2xl active:bg-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-40 touch-manipulation min-h-[52px]">
                  {busy === 'snapshot' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  Take Snapshot
                </button>
              </div>
            )}

            {/* Witnesses */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2.5">
                <p className={sectionLabel}><UserCheck className="w-3.5 h-3.5 inline mr-1 text-violet-400" />Witnesses</p>
                {(event.witnesses ?? []).length > 0 && (
                  <div className="space-y-1.5">
                    {(event.witnesses as AdminWitness[]).map((w) => (
                      <div key={w.id} className="flex items-center justify-between bg-black/30 border border-white/10 rounded-xl px-3 py-3 gap-3">
                        <div className="min-w-0">
                          <p className="text-white text-sm font-semibold truncate">{w.witnessName}</p>
                          <p className="text-gray-500 text-xs">{w.witnessRole}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${w.status === 'APPROVED' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-amber-400 border-amber-500/30 bg-amber-500/10'}`}>{w.status}</span>
                          {w.status === 'PENDING' && (
                            <button onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))} disabled={!!busy}
                              className="text-xs font-bold text-indigo-400 bg-indigo-500/15 border border-indigo-500/30 px-3 py-1.5 rounded-xl active:bg-indigo-500/25 touch-manipulation disabled:opacity-40">Approve</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Witness name" className={inp} />
                  <input value={wRole} onChange={(e) => setWRole(e.target.value)} placeholder="Role / Title" className={inp} />
                  <button onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                    disabled={!!busy || !wName || !wRole}
                    className="w-full flex items-center justify-center gap-2 text-sm font-bold bg-indigo-600 active:bg-indigo-700 active:scale-[0.98] text-white px-4 py-3.5 rounded-2xl transition-all disabled:opacity-40 touch-manipulation min-h-[52px] shadow-lg shadow-indigo-600/20">
                    {busy === 'witness' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
                    Add Witness
                  </button>
                </div>
              </div>
            )}

            {/* Legal Auth */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2.5">
                <p className={sectionLabel}><ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-400" />Legal Authorization</p>
                {event.mechanic ? (
                  <div className="bg-emerald-500/8 border border-emerald-500/25 rounded-2xl px-4 py-3.5 space-y-1">
                    <p className="text-emerald-400 font-bold text-sm">✅ Recorded</p>
                    <p className="text-gray-400 text-xs">Ref: <span className="text-white font-semibold">{event.mechanic.legalAuthRef}</span></p>
                    <p className="text-gray-400 text-xs">Method: <span className="text-white font-semibold">{event.mechanic.mechanicDesc}</span></p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input value={authRef} onChange={(e) => setAuthRef(e.target.value)} placeholder="Legal auth ref (e.g. AUTH-2025-001)" className={inp} />
                    <input value={mechDesc} onChange={(e) => setMechDesc(e.target.value)} placeholder="Draw mechanic description" className={inp} />
                    <button onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                      disabled={!!busy || !authRef || !mechDesc}
                      className="w-full flex items-center justify-center gap-2 text-sm font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-4 py-3.5 rounded-2xl active:bg-emerald-500/20 active:scale-[0.98] transition-all disabled:opacity-40 touch-manipulation min-h-[52px]">
                      {busy === 'mechanic' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      Record Authorization
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Phase 2: Go Live ── */}
          {event.status === 'SCHEDULED' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-black flex-shrink-0">2</span>
                <p className="text-sm font-bold text-white">Start the Draw</p>
              </div>
              <button
                onClick={() => act('live', () => adminApi.startLiveDraw(event.id))}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 bg-red-600 active:bg-red-700 active:scale-[0.97] text-white font-black py-5 rounded-2xl transition-all disabled:opacity-40 touch-manipulation text-lg min-h-[64px] shadow-xl shadow-red-600/30"
              >
                {busy === 'live' ? <Loader2 className="w-6 h-6 animate-spin" /> : <Radio className="w-6 h-6" />}
                🔴 Go Live — Start Draw
              </button>
            </div>
          )}

          {/* ── Completed: Results ── */}
          {event.status === 'COMPLETED' && eventPicks.filter((p) => p.isRevealed).length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-sm font-bold text-white">🏆 Draw Results</p>
                <div className="flex items-center gap-2">
                  <Link href={`/arena/winners/${event.raffleId}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-2 rounded-xl touch-manipulation">
                    <Trophy className="w-3.5 h-3.5" /> Winners
                  </Link>
                  <Link href={`/arena/live/${event.id}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-3 py-2 rounded-xl touch-manipulation">
                    <ExternalLink className="w-3.5 h-3.5" /> Arena
                  </Link>
                </div>
              </div>
              <div className="space-y-2">
                {eventPicks.filter((p) => p.isRevealed).map((p) => (
                  <div key={p.prizeIndex} className="relative overflow-hidden bg-emerald-500/5 border border-emerald-500/25 rounded-2xl px-4 py-3.5 flex items-center gap-3">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-2xl" />
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center flex-shrink-0">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-wide">{eventPrizes[p.prizeIndex]?.label ?? `Prize ${p.prizeIndex + 1}`}</p>
                      <p className="text-white font-black text-sm truncate">{p.winnerName ?? '—'}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-gray-600 text-[10px]">Ticket</p>
                      <p className="text-indigo-400 font-black font-mono">#{String(p.ticketNumber ?? 0).padStart(4, '0')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Live Draw Controls ── */}
          {event.status === 'LIVE' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center text-white text-xs font-black flex-shrink-0">2</span>
                <p className="text-sm font-bold text-white">Live Draw Controls</p>
              </div>
              <LiveDrawControls event={event} onRefresh={onRefresh} />
            </div>
          )}

          {err && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-3">{err}</p>}
        </div>
      )}
    </div>
  );
}

/* ── Claims Panel ────────────────────────────────────────────────── */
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

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 text-indigo-400 animate-spin" /></div>;

  return (
    <div className="space-y-3">
      {claims.length === 0 && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
          <Trophy className="w-10 h-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No claims submitted yet</p>
        </div>
      )}
      {claims.map((c) => (
        <div key={c.id} className="bg-white/5 border border-white/10 rounded-2xl px-4 py-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-white text-sm truncate">{c.fullName}</p>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${
              c.status === 'APPROVED' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
              c.status === 'REJECTED' ? 'bg-red-500/15 text-red-400 border-red-500/30' :
              'bg-amber-500/15 text-amber-400 border-amber-500/30'
            }`}>{c.status}</span>
          </div>
          <p className="text-gray-500 text-xs">{c.draw?.raffle?.title} · {c.contactEmail}</p>
          <p className="text-gray-700 text-[11px] font-mono">ID: {c.idDocRef}</p>
          {c.status === 'PENDING' && (
            <div className="flex gap-2 pt-1">
              <button onClick={() => review(c.id, 'APPROVED', 'ID verified')} disabled={!!busy}
                className="flex-1 flex items-center justify-center text-sm font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 py-3.5 rounded-2xl active:bg-emerald-500/20 active:scale-[0.98] transition-all disabled:opacity-40 touch-manipulation min-h-[52px]">
                {busy === c.id ? <Loader2 className="w-4 h-4 animate-spin" /> : '✅ Approve'}
              </button>
              <button onClick={() => review(c.id, 'REJECTED', 'ID mismatch')} disabled={!!busy}
                className="flex-1 flex items-center justify-center text-sm font-bold text-red-400 bg-red-500/10 border border-red-500/25 py-3.5 rounded-2xl active:bg-red-500/20 active:scale-[0.98] transition-all disabled:opacity-40 touch-manipulation min-h-[52px]">
                ❌ Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Main Page ───────────────────────────────────────────────────── */
const EMPTY_FORM = { raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' };

export default function AdminArenaPage() {
  const [section, setSection]           = useState<Section>('events');
  const [events, setEvents]             = useState<AdminDrawEvent[]>([]);
  const [raffles, setRaffles]           = useState<{ id: string; title: string; status: string }[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showCreate, setShowCreate]     = useState(false);
  const [creating, setCreating]         = useState(false);
  const [createErr, setCreateErr]       = useState('');
  const [createForm, setCreateForm]     = useState(EMPTY_FORM);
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

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  async function toggleDemo() {
    setDemoToggling(true);
    try {
      const res = await adminApi.setDemoMode(!demoMode);
      setDemoMode(res.enabled);
    } finally { setDemoToggling(false); }
  }

  async function handleSeedSandbox() {
    if (!confirm('This will DELETE any existing sandbox raffle and create a fresh one with 20 demo tickets. Continue?')) return;
    setSeeding(true); setSeedMsg('');
    try {
      const res = await adminApi.seedSandbox();
      setSeedMsg(`✅ ${res.message}`);
      await loadEvents();
    } catch (e: unknown) {
      setSeedMsg(`❌ ${e instanceof Error ? e.message : 'Failed'}`);
    } finally { setSeeding(false); }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateErr(''); setCreating(true);
    try {
      await adminApi.createDrawEvent({
        raffleId: createForm.raffleId,
        title: createForm.title,
        description: createForm.description,
        scheduledAt: new Date(createForm.scheduledAt).toISOString(),
        youtubeVideoId: createForm.youtubeVideoId || undefined,
      });
      setShowCreate(false);
      setCreateForm(EMPTY_FORM);
      await loadEvents();
    } catch (e: unknown) {
      setCreateErr(e instanceof Error ? e.message : 'Failed to create event');
    } finally { setCreating(false); }
  }

  const liveEvent = events.find((e) => e.status === 'LIVE');

  return (
    <div className="space-y-4 pb-8">

      {/* Live banner */}
      {liveEvent && (
        <div className="sticky top-12 z-10 -mx-4 px-4 py-3 bg-red-600 flex items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="text-white font-bold text-sm truncate">LIVE: {liveEvent.title}</span>
          </div>
          <Link href={`/arena/live/${liveEvent.id}`} target="_blank"
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-white/20 px-3 py-1.5 rounded-xl touch-manipulation flex-shrink-0 active:bg-white/30">
            <ExternalLink className="w-3.5 h-3.5" /> View
          </Link>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white">Draw Arena</h1>
        <p className="text-xs text-gray-500 mt-0.5">Manage live draw events and winner claims</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-black/30 border border-white/10 p-1 rounded-2xl">
        {(['events', 'claims'] as Section[]).map((s) => (
          <button key={s} onClick={() => setSection(s)}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all touch-manipulation ${
              section === s ? 'bg-white/10 text-white shadow' : 'text-gray-600 active:text-gray-400'
            }`}>
            {s === 'events' ? '📅 Events' : '🏆 Claims'}
          </button>
        ))}
      </div>

      {/* Utility row */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={handleSeedSandbox} disabled={seeding}
          className="flex flex-col items-center justify-center gap-1 py-3.5 rounded-2xl text-xs font-bold border bg-violet-500/10 border-violet-500/25 text-violet-300 active:bg-violet-500/20 active:scale-[0.97] transition-all touch-manipulation min-h-[60px]">
          {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Beaker className="w-4 h-4" />}
          Seed Sandbox
        </button>
        <button onClick={toggleDemo} disabled={demoToggling}
          className={`flex flex-col items-center justify-center gap-1 py-3.5 rounded-2xl text-xs font-bold border transition-all active:scale-[0.97] touch-manipulation min-h-[60px] ${
            demoMode ? 'bg-amber-500/15 border-amber-500/30 text-amber-300' : 'bg-black/30 border-white/10 text-gray-500'
          }`}>
          {demoToggling ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
          Demo {demoMode ? 'ON' : 'OFF'}
        </button>
        <button onClick={toggleSound}
          className={`flex flex-col items-center justify-center gap-1 py-3.5 rounded-2xl text-xs font-bold border transition-all active:scale-[0.97] touch-manipulation min-h-[60px] ${
            soundOn ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-black/30 border-white/10 text-gray-500'
          }`}>
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          Sound {soundOn ? 'ON' : 'OFF'}
        </button>
      </div>

      {seedMsg && (
        <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 border text-sm ${
          seedMsg.startsWith('✅') ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300' : 'bg-red-500/10 border-red-500/25 text-red-300'
        }`}>
          <span className="flex-1 text-xs">{seedMsg}</span>
          <button onClick={() => setSeedMsg('')} className="text-lg opacity-50 touch-manipulation">×</button>
        </div>
      )}

      {demoMode && (
        <div className="flex items-start gap-3 bg-amber-500/8 border border-amber-500/25 rounded-2xl px-4 py-3">
          <FlaskConical className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 text-sm font-bold">Demo Mode is ON</p>
            <p className="text-amber-400/60 text-xs mt-0.5">Public Arena shows a scripted demo. Toggle off to restore live mode.</p>
          </div>
        </div>
      )}

      {/* Events section */}
      {section === 'events' && (
        <>
          <button
            onClick={() => { setShowCreate((v) => !v); setCreateErr(''); }}
            className="w-full flex items-center justify-center gap-2 text-sm font-bold bg-black/30 border border-white/10 text-gray-400 px-4 py-3.5 rounded-2xl active:bg-white/5 active:scale-[0.98] transition-all touch-manipulation min-h-[52px]"
          >
            {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showCreate ? 'Cancel' : '+ Create Draw Event'}
          </button>

          {showCreate && (
            <form onSubmit={handleCreate} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
              <h3 className="font-bold text-white text-base">New Draw Event</h3>
              {createErr && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">{createErr}</p>}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Raffle *</label>
                  <select required value={createForm.raffleId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, raffleId: e.target.value }))}
                    className={inp}>
                    <option value="">— Select a raffle —</option>
                    {raffles.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.status})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Event Title *</label>
                  <input required value={createForm.title}
                    onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="BYS December Draw" className={inp} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Description</label>
                  <input value={createForm.description}
                    onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Optional" className={inp} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">YouTube Video ID</label>
                  <input value={createForm.youtubeVideoId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, youtubeVideoId: e.target.value }))}
                    placeholder="e.g. dQw4w9WgXcQ" className={inp} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Scheduled At *</label>
                  <input required type="datetime-local" value={createForm.scheduledAt}
                    onChange={(e) => setCreateForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                    className={inp} />
                </div>
              </div>
              <button type="submit" disabled={creating}
                className={btnPrimary}>
                {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Globe className="w-5 h-5" />}
                Create Event
              </button>
            </form>
          )}

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 text-indigo-400 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center">
              <Radio className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No draw events yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <EventPanel
                  key={ev.id}
                  event={ev}
                  open={!!openMap[ev.id]}
                  setOpen={(v) => setOpenMap((m) => ({ ...m, [ev.id]: v }))}
                  onRefresh={loadEvents}
                />
              ))}
            </div>
          )}
        </>
      )}

      {section === 'claims' && (
        <div className="space-y-4">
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
