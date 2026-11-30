'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, ChevronDown, ChevronUp, Plus, X, Trash2, FlaskConical, ExternalLink, Beaker, Eye,
} from 'lucide-react';
import Link from 'next/link';
import { adminApi, type AdminDrawEvent, type AdminDrawSnapshot, type AdminWitness, type AdminWinnerClaim } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

type Section = 'events' | 'claims';

const EVENT_STATUS_STYLE: Record<string, string> = {
  SCHEDULED: 'bg-blue-500/10 text-blue-400 ring-blue-500/30',
  LIVE:      'bg-red-500/10 text-red-400 ring-red-500/30',
  COMPLETED: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30',
  CANCELLED: 'bg-gray-500/10 text-gray-400 ring-gray-500/30',
};

const inputCls = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent';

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
    <div className="border border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 bg-gray-800/50 border-b border-gray-800">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-xs font-bold text-white">Public Transparency Log</span>
        <span className="ml-auto text-xs text-gray-500">{entries.length} actions broadcast</span>
      </div>
      <div className="max-h-64 overflow-y-auto p-2 space-y-1.5 bg-gray-900">
        {entries.length === 0 && <p className="text-gray-600 text-xs text-center py-4">No actions yet</p>}
        {entries.map((e) => (
          <div key={e.seq} className="rounded-lg border border-gray-800 bg-gray-800/40 px-3 py-2 space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs">{ICONS[e.type] ?? '•'}</span>
              <span className="text-white text-xs font-medium flex-1">{e.label}</span>
              <span className="text-gray-600 text-xs font-mono">{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
            <p className="text-gray-400 text-xs pl-5">{e.detail}</p>
            {e.proof && <p className="text-gray-600 text-xs font-mono pl-5 truncate">🔐 {e.proof}</p>}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

function LiveDrawControls({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [busy, setBusy]               = useState('');
  const [err, setErr]                 = useState('');
  const [scrambleSec, setScrambleSec] = useState(30);
  const [now, setNow]                 = useState(Date.now());

  // Re-render every second so scramble countdown stays live
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const ev = event as unknown as {
    raffle?: { prizes?: Array<{ label: string }>; scrambleStartedAt?: string; scrambleDurationSec?: number };
    liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean }>;
    scrambleStartedAt?: string;
    scrambleDurationSec?: number;
  };

  const prizes: Array<{ label: string }> = ev.raffle?.prizes?.length
    ? ev.raffle.prizes
    : [{ label: 'Grand Prize' }];

  const picks: Array<{ prizeIndex: number; isRevealed: boolean }> = ev.liveDrawPicks ?? [];
  const allRevealed = prizes.length > 0 && picks.filter((p) => p.isRevealed).length === prizes.length;

  // Scramble state from event fields
  const scrambleStartedAt   = (event as unknown as { scrambleStartedAt?: string }).scrambleStartedAt ?? null;
  const scrambleDurationSec = (event as unknown as { scrambleDurationSec?: number }).scrambleDurationSec ?? null;
  const scrambleActive = scrambleStartedAt && scrambleDurationSec
    ? (now - new Date(scrambleStartedAt).getTime()) / 1000 < scrambleDurationSec
    : false;
  const scrambleRemaining = scrambleStartedAt && scrambleDurationSec
    ? Math.max(0, scrambleDurationSec - (now - new Date(scrambleStartedAt).getTime()) / 1000)
    : 0;

  // Prize awaiting reveal (picked but not yet revealed) — highest priority
  const pendingRevealIdx  = picks.findIndex((p) => !p.isRevealed);
  const pendingRevealPick = pendingRevealIdx >= 0 ? picks[pendingRevealIdx] : undefined;

  // Active prize for picking: first not-yet-picked where all previous are revealed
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
  const activePick     = pendingRevealPick;

  // scrambleWasStarted is only true if the scramble belongs to the CURRENT prize being drawn.
  // We detect this by checking scrambleStartedAt is AFTER the last reveal timestamp.
  // Since we don’t have per-pick timestamps here, we use a simpler rule:
  // scramble is valid for the current prize only if no pick exists yet for activePickIdx.
  const scrambleIsForCurrentPrize = activePickIdx >= 0 && !picks.find((p) => p.prizeIndex === activePickIdx);
  const scrambleWasStarted = !!scrambleStartedAt && scrambleIsForCurrentPrize;

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  return (
    <div className="space-y-4 pt-2 border-t border-gray-800">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <Radio className="w-4 h-4 text-red-400 animate-pulse" />
          Phase 2 — Live Draw Controls
        </h4>
        <Link href={`/arena/live/${event.id}`} target="_blank"
          className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg transition-colors">
          <ExternalLink className="w-3.5 h-3.5" /> Arena Screen
        </Link>
      </div>

      {/* Active prize action box */}
      {(activePrizeIdx >= 0 || !!pendingRevealPick) && (
        <div className="bg-gray-800 border border-indigo-500/40 rounded-xl px-4 py-4 space-y-3">
          <p className="text-indigo-300 text-xs font-bold uppercase tracking-widest">
            Now drawing: <span className="text-white">{prizes[activePrizeIdx >= 0 ? activePrizeIdx : pendingRevealPick!.prizeIndex]?.label}</span>
          </p>

          {/* Step 1 + 2: Scramble then Pick (only if not yet picked) */}
          {!activePick && activePickIdx >= 0 && (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-gray-400 text-xs">Duration:</span>
                {[10, 20, 30, 60].map((s) => (
                  <button key={s} onClick={() => setScrambleSec(s)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      scrambleSec === s ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-gray-500'
                    }`}>{s}s</button>
                ))}
                <input type="number" min={5} max={300} value={scrambleSec}
                  onChange={(e) => setScrambleSec(Number(e.target.value))}
                  className="w-16 bg-gray-700 border border-gray-600 rounded-lg px-2 py-1 text-white text-xs text-center" />
              </div>

              {/* Scramble button — disabled while running */}
              <button
                onClick={() => act('scramble', () => adminApi.startScramble(event.id, scrambleSec))}
                disabled={!!busy || scrambleActive}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition-colors disabled:opacity-50 text-sm"
              >
                {busy === 'scramble'
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Play className="w-4 h-4" />}
                {scrambleActive
                  ? `🎲 Scrambling… ${scrambleRemaining.toFixed(1)}s`
                  : '▶ Start Scramble'}
              </button>

              {/* Pick button — only appears after scramble finishes */}
              {scrambleWasStarted && !scrambleActive && (
                <button
                  onClick={() => act(`pick-${activePickIdx}`, () => adminApi.pickPrize(event.id, activePickIdx))}
                  disabled={!!busy}
                  className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-bold py-3 rounded-xl transition-colors disabled:opacity-40 text-sm"
                >
                  {busy === `pick-${activePickIdx}`
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Trophy className="w-4 h-4" />}
                  🎫 Pick a Ticket
                </button>
              )}
            </>
          )}

          {/* Step 3: Reveal — only after pick, before reveal */}
          {activePick && !activePick.isRevealed && (
            <button
              onClick={() => act(`reveal-${activePick.prizeIndex}`, () => adminApi.revealPrize(event.id, activePick.prizeIndex))}
              disabled={!!busy}
              className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40 text-sm animate-pulse"
            >
              {busy === `reveal-${activePick.prizeIndex}`
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Eye className="w-4 h-4" />}
              👁️ Reveal Ticket Number!
            </button>
          )}
        </div>
      )}

      {/* All prizes status list */}
      <div className="space-y-2">
        {prizes.map((prize, idx) => {
          const pick       = picks.find((p) => p.prizeIndex === idx);
          const isPicked   = !!pick;
          const isRevealed = pick?.isRevealed ?? false;
          const isActive   = idx === activePrizeIdx;
          return (
            <div key={idx} className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
              isRevealed ? 'border-emerald-500/30 bg-emerald-500/5'
              : isPicked  ? 'border-amber-500/30 bg-amber-500/5'
              : isActive  ? 'border-indigo-500/40 bg-indigo-500/5'
                          : 'border-gray-800 bg-gray-900 opacity-40'
            }`}>
              <div>
                <p className="text-white text-sm font-semibold">{prize.label}</p>
                <p className="text-xs mt-0.5">
                  {isRevealed ? <span className="text-emerald-400">✅ Winner revealed</span>
                  : isPicked   ? <span className="text-amber-400">🎯 Ticket picked — awaiting reveal</span>
                  : isActive   ? <span className="text-indigo-400">🎲 Active now</span>
                               : <span className="text-gray-600">🔒 Complete previous prize first</span>}
                </p>
              </div>
              {isRevealed && <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />}
              {!isActive && !isRevealed && !isPicked && <span className="text-gray-700 text-lg">🔒</span>}
            </div>
          );
        })}
      </div>

      {/* Phase 3 — Finalize */}
      {allRevealed && (
        <div className="pt-3 border-t border-gray-800 space-y-2">
          <p className="text-xs font-bold text-white">Phase 3 — Finalize Draw</p>
          <p className="text-gray-500 text-xs">All prizes revealed. Finalize to officially close the raffle and notify winners.</p>
          <button
            onClick={() => { if (!confirm('Finalize and close the raffle? This is irreversible.')) return; act('finalize', () => adminApi.executeDraw(event.id)); }}
            disabled={!!busy}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40"
          >
            {busy === 'finalize' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Finalize & Close Raffle
          </button>
        </div>
      )}

      <AdminActivityLog eventId={event.id} />

      {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{err}</p>}
    </div>
  );
}

function GateStatus({ event }: { event: AdminDrawEvent }) {
  const hasMechanic = !!event.mechanic;
  const hasWitness  = (event.witnesses ?? []).some((w) => w.status === 'APPROVED');
  const hasSnapshot = (event._count?.snapshots ?? 0) > 0;
  const allGreen    = hasMechanic && hasWitness && hasSnapshot;

  return (
    <div className={`rounded-lg p-4 border text-xs space-y-2 ${allGreen ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-amber-500/30 bg-amber-500/10'}`}>
      <p className={`font-semibold text-sm ${allGreen ? 'text-emerald-400' : 'text-amber-400'}`}>
        {allGreen ? '✅ All gates passed — draw can be executed' : '⚠️ Gates incomplete — draw blocked'}
      </p>
      {[
        { label: 'Legal authorization recorded', ok: hasMechanic },
        { label: 'At least one approved witness', ok: hasWitness },
        { label: 'Ticket pool snapshot taken',    ok: hasSnapshot },
      ].map(({ label, ok }) => (
        <div key={label} className={`flex items-center gap-2 ${ok ? 'text-emerald-400' : 'text-amber-400'}`}>
          {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
          {label}
        </div>
      ))}
    </div>
  );
}

function EventPanel({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [open, setOpen]         = useState(false);
  const [busy, setBusy]         = useState('');
  const [err, setErr]           = useState('');
  const [wName, setWName]       = useState('');
  const [wRole, setWRole]       = useState('');
  const [authRef, setAuthRef]   = useState('');
  const [mechDesc, setMechDesc] = useState('');

  // Derived event data needed for winners summary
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

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-800/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 flex-shrink-0 ${EVENT_STATUS_STYLE[event.status] ?? 'bg-gray-500/10 text-gray-400 ring-gray-500/30'}`}>
            {event.status}
          </span>
          <span className="font-semibold text-white truncate">{event.title}</span>
          <span className="text-gray-500 text-xs flex-shrink-0">{formatDate(event.scheduledAt)}</span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {event.status !== 'COMPLETED' && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDelete(); }}
              disabled={!!busy}
              className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40"
              title="Delete event"
            >
              {busy === 'delete' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            </button>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
        </div>
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-gray-800">

          {/* ── PHASE 1: PRE-DRAW ── */}
          <div className="pt-4 space-y-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Phase 1 — Pre-Draw Compliance</p>
            <GateStatus event={event} />

            {/* Snapshot */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5 text-indigo-400" /> Ticket Pool Snapshot
                </h4>
                {(event.snapshots ?? []).length > 0 ? (
                  <div className="space-y-1">
                    {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                      <div key={s.id} className="text-xs font-mono bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                        <span className="text-emerald-400 font-semibold">{s.ticketCount} tickets</span>
                        <span className="text-gray-500"> · {s.participantCount} participants · {s.ticketPoolHash.slice(0, 16)}… · {formatDate(s.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-gray-500 text-xs">No snapshot taken yet.</p>}
                <button onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))} disabled={!!busy}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                  {busy === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  Take Snapshot
                </button>
              </div>
            )}

            {/* Witnesses */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-violet-400" /> Witnesses
                </h4>
                {(event.witnesses ?? []).length > 0 && (
                  <div className="space-y-1">
                    {(event.witnesses as AdminWitness[]).map((w) => (
                      <div key={w.id} className="flex items-center justify-between text-xs bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                        <span className="text-white font-medium">{w.witnessName} <span className="text-gray-400">({w.witnessRole})</span></span>
                        <div className="flex items-center gap-2">
                          <span className={w.status === 'APPROVED' ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>{w.status}</span>
                          {w.status === 'PENDING' && (
                            <button onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))} disabled={!!busy}
                              className="text-indigo-400 hover:text-indigo-300 font-medium underline disabled:opacity-40">Approve</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Witness name" className={inputCls} />
                  <input value={wRole} onChange={(e) => setWRole(e.target.value)} placeholder="Role" className={inputCls} />
                  <button onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                    disabled={!!busy || !wName || !wRole}
                    className="flex-shrink-0 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-40">
                    {busy === 'witness' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add'}
                  </button>
                </div>
              </div>
            )}

            {/* Legal Authorization */}
            {event.status !== 'COMPLETED' && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Legal Authorization
                </h4>
                {event.mechanic ? (
                  <div className="text-xs bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-3 space-y-1">
                    <p className="text-emerald-400 font-semibold">✅ Recorded</p>
                    <p className="text-gray-300">Ref: <span className="font-medium text-white">{event.mechanic.legalAuthRef}</span></p>
                    <p className="text-gray-300">Method: <span className="font-medium text-white">{event.mechanic.mechanicDesc}</span></p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input value={authRef} onChange={(e) => setAuthRef(e.target.value)} placeholder="Legal auth ref (e.g. AUTH-2025-001)" className={inputCls} />
                    <input value={mechDesc} onChange={(e) => setMechDesc(e.target.value)} placeholder="Draw mechanic description" className={inputCls} />
                    <button onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                      disabled={!!busy || !authRef || !mechDesc}
                      className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                      {busy === 'mechanic' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                      Record Authorization
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Go Live button — only when SCHEDULED and all gates green */}
            {event.status === 'SCHEDULED' && (
              <button
                onClick={() => act('live', () => adminApi.startLiveDraw(event.id))}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40"
              >
                {busy === 'live' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                Go Live — Start Draw
              </button>
            )}
          </div>

          {/* ── COMPLETED: Winners Summary ── */}
          {event.status === 'COMPLETED' && eventPicks.filter((p) => p.isRevealed).length > 0 && (
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Draw Results</p>
                <div className="flex items-center gap-2">
                  <Link href={`/arena/winners/${event.raffleId}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg transition-colors">
                    <Trophy className="w-3 h-3" /> Winners Page
                  </Link>
                  <Link href={`/arena/live/${event.id}`} target="_blank"
                    className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 rounded-lg transition-colors">
                    <ExternalLink className="w-3 h-3" /> Arena
                  </Link>
                </div>
              </div>
              <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 space-y-0.5 text-xs">
                <p className="text-white font-semibold">{event.title}</p>
                <p className="text-gray-400">{new Date(event.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <div className="space-y-2">
                {eventPicks.filter((p) => p.isRevealed).map((p) => (
                  <div key={p.prizeIndex} className="relative overflow-hidden bg-gradient-to-r from-emerald-500/10 via-gray-900 to-gray-900 border border-emerald-500/30 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 rounded-l-xl" />
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-emerald-400 text-xs font-bold uppercase tracking-wide">{eventPrizes[p.prizeIndex]?.label ?? `Prize ${p.prizeIndex + 1}`}</p>
                      <p className="text-white font-bold text-sm truncate">{p.winnerName ?? '—'}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-gray-500 text-xs">Ticket</p>
                      <p className="text-indigo-400 font-black font-mono">#{String(p.ticketNumber ?? 0).padStart(4, '0')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── PHASE 2 & 3: LIVE DRAW CONTROLS ── */}
          {event.status === 'LIVE' && (
            <LiveDrawControls event={event} onRefresh={onRefresh} />
          )}

          {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{err}</p>}
        </div>
      )}
    </div>
  );
}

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

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>;

  return (
    <div className="space-y-3">
      {claims.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
          <Trophy className="w-10 h-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No claims submitted yet</p>
        </div>
      )}
      {claims.map((c) => (
        <div key={c.id} className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-white">{c.fullName}</p>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ring-1 ${
              c.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30' :
              c.status === 'REJECTED' ? 'bg-red-500/10 text-red-400 ring-red-500/30' :
              'bg-amber-500/10 text-amber-400 ring-amber-500/30'
            }`}>{c.status}</span>
          </div>
          <p className="text-gray-400 text-xs">{c.draw?.raffle?.title} · {c.contactEmail} · {c.contactPhone}</p>
          <p className="text-gray-600 text-xs font-mono">ID: {c.idDocRef}</p>
          {c.status === 'PENDING' && (
            <div className="flex gap-2 pt-1">
              <button onClick={() => review(c.id, 'APPROVED', 'ID verified')} disabled={!!busy}
                className="flex-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 py-2 rounded-lg transition-colors disabled:opacity-40">
                {busy === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Approve'}
              </button>
              <button onClick={() => review(c.id, 'REJECTED', 'ID mismatch')} disabled={!!busy}
                className="flex-1 text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 py-2 rounded-lg transition-colors disabled:opacity-40">
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const EMPTY_FORM = { raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' };

export default function AdminArenaPage() {
  const [section, setSection]       = useState<Section>('events');
  const [events, setEvents]         = useState<AdminDrawEvent[]>([]);
  const [raffles, setRaffles]       = useState<{ id: string; title: string; status: string }[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [createErr, setCreateErr]   = useState('');
  const [createForm, setCreateForm] = useState(EMPTY_FORM);
  const [demoMode, setDemoMode]     = useState(false);
  const [demoToggling, setDemoToggling] = useState(false);
  const [seeding, setSeeding]       = useState(false);
  const [seedMsg, setSeedMsg]       = useState('');

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await adminApi.listDrawEvents();
      setEvents(data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }

  useEffect(() => {
    loadEvents();
    adminApi.listRaffles().then(setRaffles).catch(() => {});
    adminApi.getDemoMode().then((r) => setDemoMode(r.enabled)).catch(() => {});
  }, []);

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
    setCreateErr('');
    setCreating(true);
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
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Draw Arena</h1>
          <p className="text-sm text-gray-500">Manage live draw events and winner claims</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Sandbox Seed */}
          <button
            onClick={handleSeedSandbox}
            disabled={seeding}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border bg-violet-500/10 border-violet-500/30 text-violet-300 hover:bg-violet-500/20 transition-all"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Beaker className="w-4 h-4" />}
            Seed Sandbox Demo
          </button>
          {/* Demo Mode Toggle */}
          <button
            onClick={toggleDemo}
            disabled={demoToggling}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
              demoMode
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
            }`}
          >
            {demoToggling
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <FlaskConical className="w-4 h-4" />}
            {demoMode ? 'Demo Mode ON' : 'Demo Mode OFF'}
            <span className={`w-8 h-4 rounded-full transition-colors relative flex-shrink-0 ${
              demoMode ? 'bg-amber-500' : 'bg-gray-600'
            }`}>
              <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
                demoMode ? 'translate-x-4' : 'translate-x-0.5'
              }`} />
            </span>
          </button>

          <div className="flex gap-1.5">
            {(['events', 'claims'] as Section[]).map((s) => (
              <button key={s} onClick={() => setSection(s)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  section === s ? 'bg-indigo-600 text-white' : 'bg-gray-800 border border-gray-700 text-gray-400 hover:text-white'
                }`}>
                {s === 'events' ? 'Draw Events' : 'Claims'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Seed message */}
      {seedMsg && (
        <div className={`flex items-start gap-3 rounded-xl px-4 py-3 border text-sm ${
          seedMsg.startsWith('✅')
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-red-500/10 border-red-500/30 text-red-300'
        }`}>
          <span>{seedMsg}</span>
          <button onClick={() => setSeedMsg('')} className="ml-auto text-xs opacity-60 hover:opacity-100">×</button>
        </div>
      )}

      {/* Demo mode info banner */}
      {demoMode && (
        <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
          <FlaskConical className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 text-sm font-semibold">Demo Mode is ON</p>
            <p className="text-amber-400/70 text-xs mt-0.5">
              The public Arena page at <code className="text-amber-300">/arena</code> is now showing a scripted demonstration draw to your staff. Real events are hidden. Toggle off to restore live mode.
            </p>
          </div>
        </div>
      )}

      {section === 'events' && (
        <>
          <button
            onClick={() => { setShowCreate((v) => !v); setCreateErr(''); }}
            className="flex items-center gap-2 text-sm font-medium bg-gray-800 border border-gray-700 hover:border-gray-600 text-gray-300 hover:text-white px-4 py-2 rounded-lg transition-colors"
          >
            {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showCreate ? 'Cancel' : 'Create Draw Event'}
          </button>

          {showCreate && (
            <form onSubmit={handleCreate} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <h3 className="font-semibold text-white">New Draw Event</h3>
              {createErr && (
                <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{createErr}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-400 mb-1">Raffle <span className="text-red-400">*</span></label>
                  <select
                    required
                    value={createForm.raffleId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, raffleId: e.target.value }))}
                    className={inputCls}
                  >
                    <option value="">— Select a raffle —</option>
                    {raffles.map((r) => (
                      <option key={r.id} value={r.id}>{r.title} ({r.status})</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-400 mb-1">Event Title <span className="text-red-400">*</span></label>
                  <input
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="BYS December Draw"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                  <input
                    value={createForm.description}
                    onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Optional"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">YouTube Video ID</label>
                  <input
                    value={createForm.youtubeVideoId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, youtubeVideoId: e.target.value }))}
                    placeholder="e.g. dQw4w9WgXcQ"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-400 mb-1">Scheduled At <span className="text-red-400">*</span></label>
                  <input
                    required
                    type="datetime-local"
                    value={createForm.scheduledAt}
                    onChange={(e) => setCreateForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg transition-colors disabled:opacity-40"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                Create Event
              </button>
            </form>
          )}

          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
              <Radio className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No draw events yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => <EventPanel key={ev.id} event={ev} onRefresh={loadEvents} />)}
            </div>
          )}
        </>
      )}

      {section === 'claims' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-semibold text-white">Winner Claims</h2>
          </div>
          <ClaimsPanel />
        </div>
      )}
    </div>
  );
}
