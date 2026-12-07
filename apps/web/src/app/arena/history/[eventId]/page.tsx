'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { authApi, type DrawHistory } from '@/lib/auth/api';
import {
  Trophy, ShieldCheck, Camera, UserCheck, Flag, CheckCircle2,
  Clock, Loader2, ChevronLeft, RefreshCw, Hash, ExternalLink,
} from 'lucide-react';

function pad(n: number, max = 9999) {
  return String(n).padStart(max >= 10000 ? 5 : 4, '0');
}
function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

const LOG_ICONS: Record<string, React.ReactNode> = {
  EVENT_CREATED:       <Flag className="w-3.5 h-3.5 text-blue-400" />,
  SNAPSHOT_TAKEN:      <Camera className="w-3.5 h-3.5 text-indigo-400" />,
  WITNESS_ADDED:       <UserCheck className="w-3.5 h-3.5 text-violet-400" />,
  WITNESS_APPROVED:    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />,
  LEGAL_AUTH_RECORDED: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
  DRAW_STARTED:        <Trophy className="w-3.5 h-3.5 text-red-400" />,
  TICKET_PICKED:       <Hash className="w-3.5 h-3.5 text-brand-400" />,
  WINNER_REVEALED:     <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />,
  DRAW_COMPLETED:      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
};

export default function DrawHistoryPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [history, setHistory] = useState<DrawHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try { setHistory(await authApi.getDrawHistory(eventId)); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Failed to load'); }
    finally { setLoading(false); }
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
    </div>
  );

  if (err) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
      <div className="max-w-sm text-center space-y-4">
        <p className="text-red-400 font-semibold">{err}</p>
        <button onClick={load} className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold transition-colors">
          Try Again
        </button>
      </div>
    </div>
  );

  if (!history) return null;

  const prizes = Array.isArray(history.raffle?.prizes) && (history.raffle!.prizes as unknown[]).length > 0
    ? history.raffle!.prizes as Array<{ label: string }>
    : history.prizes.map((p) => ({ label: p.prizeLabel }));

  const maxTicket = history.snapshot?.ticketCount ?? 9999;

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Sticky header */}
      <div className="border-b border-dark-700 bg-dark-800/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <a href="/arena/calendar" className="p-2 rounded-lg hover:bg-dark-700 transition-colors text-dark-400 hover:text-white">
            <ChevronLeft className="w-5 h-5" />
          </a>
          <div className="flex-1 min-w-0">
            <h1 className="text-white font-black text-base truncate">Draw History</h1>
            <p className="text-dark-400 text-xs truncate">{history.raffleTitle}</p>
          </div>
          <a href={`/arena/live/${eventId}`} target="_blank"
            className="flex items-center gap-1.5 text-xs font-bold text-brand-400 bg-brand-500/10 border border-brand-500/20 px-3 py-1.5 rounded-lg hover:bg-brand-500/15 transition-colors">
            <ExternalLink className="w-3 h-3" /> Arena
          </a>
          <button onClick={load} className="p-2 rounded-lg hover:bg-dark-700 transition-colors text-dark-400 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">

        {/* Status banner */}
        <div className={`rounded-2xl border px-5 py-4 flex items-center gap-3 ${
          history.status === 'COMPLETED' ? 'bg-emerald-500/10 border-emerald-500/30' :
          history.status === 'LIVE'      ? 'bg-red-500/10 border-red-500/30' :
                                           'bg-dark-800 border-dark-700'
        }`}>
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
            history.status === 'COMPLETED' ? 'bg-emerald-500' :
            history.status === 'LIVE'      ? 'bg-red-500 animate-pulse' : 'bg-violet-500'
          }`} />
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm">{history.raffleTitle}</p>
            <p className="text-dark-400 text-xs">
              {history.status}
              {history.liveStartedAt && ` · Started ${fmtDateTime(history.liveStartedAt)}`}
              {history.completedAt && ` · Completed ${fmtDateTime(history.completedAt)}`}
            </p>
          </div>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${
            history.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
            history.status === 'LIVE'      ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                                             'bg-violet-500/20 text-violet-400 border-violet-500/30'
          }`}>{history.status}</span>
        </div>

        {/* 3-gate compliance cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Snapshot */}
          <div className={`rounded-2xl border p-4 space-y-2 ${history.snapshot ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-dark-700 bg-dark-800/50'}`}>
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span className="text-xs font-bold text-dark-400 uppercase tracking-widest">Snapshot</span>
              {history.snapshot && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto" />}
            </div>
            {history.snapshot ? (
              <div className="space-y-1">
                <p className="text-white font-bold text-sm">{history.snapshot.ticketCount} tickets</p>
                <p className="text-dark-400 text-xs">{history.snapshot.participantCount} participants</p>
                <p className="text-dark-500 text-[10px] font-mono break-all">{history.snapshot.ticketPoolHash.slice(0, 16)}…</p>
                <p className="text-dark-500 text-xs">{fmtTime(history.snapshot.createdAt)}</p>
              </div>
            ) : <p className="text-dark-500 text-xs">Not taken</p>}
          </div>

          {/* Witnesses */}
          <div className={`rounded-2xl border p-4 space-y-2 ${
            history.witnesses.some(w => w.approvedAt) ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-dark-700 bg-dark-800/50'
          }`}>
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-violet-400 flex-shrink-0" />
              <span className="text-xs font-bold text-dark-400 uppercase tracking-widest">Witnesses</span>
              {history.witnesses.some(w => w.approvedAt) && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto" />}
            </div>
            {history.witnesses.length > 0 ? (
              <div className="space-y-1.5">
                {history.witnesses.map((w) => (
                  <div key={w.id} className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${w.approvedAt ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <div className="min-w-0">
                      <p className="text-white text-xs font-semibold truncate">{w.witnessName}</p>
                      <p className="text-dark-500 text-[10px] truncate">{w.witnessRole}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-dark-500 text-xs">None added</p>}
          </div>

          {/* Legal auth */}
          <div className={`rounded-2xl border p-4 space-y-2 ${history.mechanic ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-dark-700 bg-dark-800/50'}`}>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span className="text-xs font-bold text-dark-400 uppercase tracking-widest">Legal Auth</span>
              {history.mechanic && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto" />}
            </div>
            {history.mechanic ? (
              <div className="space-y-1">
                <p className="text-white font-bold text-sm">{history.mechanic.legalAuthRef}</p>
                <p className="text-dark-400 text-xs leading-relaxed line-clamp-3">{history.mechanic.mechanicDesc}</p>
                <p className="text-dark-500 text-xs">{fmtTime(history.mechanic.approvedAt)}</p>
              </div>
            ) : <p className="text-dark-500 text-xs">Not recorded</p>}
          </div>
        </div>

        {/* Prize results */}
        <div className="rounded-2xl border border-dark-700 bg-dark-800/50 overflow-hidden">
          <div className="px-5 py-3 border-b border-dark-700 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-black text-white uppercase tracking-widest">Prize Results</span>
            <span className="ml-auto text-xs text-dark-500">{history.prizes.filter(p => p.pick?.isRevealed).length}/{prizes.length} revealed</span>
          </div>
          <div className="divide-y divide-dark-700">
            {prizes.map((prize, i) => {
              const entry = history.prizes.find((p) => p.prizeIndex === i);
              const pick = entry?.pick ?? null;
              const isRevealed = pick?.isRevealed ?? false;
              const isPicked = !!pick && !isRevealed;
              return (
                <div key={i} className={`px-5 py-4 flex items-center gap-4 ${
                  isRevealed ? 'bg-emerald-500/5' : isPicked ? 'bg-amber-500/5' : ''
                }`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg ${
                    isRevealed ? 'bg-emerald-500/15 border border-emerald-500/30' :
                    isPicked   ? 'bg-amber-500/15 border border-amber-500/30' :
                                 'bg-dark-900 border border-dark-700'
                  }`}>
                    {isRevealed ? '🏆' : isPicked ? '🎯' : '⏳'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold text-sm truncate">{prize.label}</p>
                    {isRevealed && pick && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                        <span className="text-emerald-400 text-xs font-bold">{pick.winnerName}</span>
                        <span className="text-dark-500 text-xs">·</span>
                        <span className="text-brand-400 font-mono text-xs font-bold">#{pad(pick.ticketNumber ?? 0, maxTicket)}</span>
                        {pick.revealedAt && <span className="text-dark-500 text-xs">{fmtTime(pick.revealedAt)}</span>}
                      </div>
                    )}
                    {isPicked && pick && (
                      <p className="text-amber-400 text-xs mt-1">Ticket #{pad(pick.ticketNumber ?? 0, maxTicket)} selected · awaiting reveal</p>
                    )}
                    {!pick && <p className="text-dark-500 text-xs mt-1">Not yet drawn</p>}
                  </div>
                  <div className="flex-shrink-0">
                    {isRevealed ? (
                      <span className="text-xs font-bold px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">✅ Revealed</span>
                    ) : isPicked ? (
                      <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">🎯 Selected</span>
                    ) : (
                      <span className="text-xs font-bold px-2 py-1 rounded-full bg-dark-700 text-dark-400">⏳ Pending</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Per-pick audit detail */}
        {history.prizes.some((p) => p.pick) && (
          <div className="rounded-2xl border border-dark-700 bg-dark-800/50 overflow-hidden">
            <div className="px-5 py-3 border-b border-dark-700 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-violet-400" />
              <span className="text-xs font-black text-white uppercase tracking-widest">Pick Audit Trail</span>
            </div>
            <div className="divide-y divide-dark-700">
              {history.prizes.filter((p) => p.pick).map((entry) => {
                const pick = entry.pick!;
                return (
                  <div key={entry.prizeIndex} className="px-5 py-4 space-y-2">
                    <p className="text-white font-bold text-sm">{entry.prizeLabel}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {pick.eligibleCount !== null && (
                        <div className="bg-dark-900/60 rounded-xl px-3 py-2">
                          <p className="text-dark-500 mb-0.5">Eligible tickets at pick time</p>
                          <p className="text-white font-bold">{pick.eligibleCount}</p>
                        </div>
                      )}
                      {pick.pickedAt && (
                        <div className="bg-dark-900/60 rounded-xl px-3 py-2">
                          <p className="text-dark-500 mb-0.5">Picked at</p>
                          <p className="text-white font-mono">{fmtTime(pick.pickedAt)}</p>
                        </div>
                      )}
                      {pick.revealedAt && (
                        <div className="bg-dark-900/60 rounded-xl px-3 py-2">
                          <p className="text-dark-500 mb-0.5">Revealed at</p>
                          <p className="text-white font-mono">{fmtTime(pick.revealedAt)}</p>
                        </div>
                      )}
                      {pick.idempotencyKey && (
                        <div className="bg-dark-900/60 rounded-xl px-3 py-2 sm:col-span-2">
                          <p className="text-dark-500 mb-0.5">Idempotency key</p>
                          <p className="text-dark-300 font-mono break-all">{pick.idempotencyKey}</p>
                        </div>
                      )}
                      {pick.shuffleHash && (
                        <div className="bg-dark-900/60 rounded-xl px-3 py-2 sm:col-span-2">
                          <p className="text-dark-500 mb-0.5">Shuffle hash (SHA-256 of Fisher-Yates sequence)</p>
                          <p className="text-violet-300 font-mono break-all text-[10px]">{pick.shuffleHash}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Snapshot hash verification */}
        {history.snapshot && (
          <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-5 py-4 space-y-2">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Snapshot Verification</span>
            </div>
            <p className="text-dark-300 text-xs">
              The ticket pool was locked before the draw started. Anyone can independently verify the pool by hashing the sorted ticket IDs and comparing to the recorded hash.
            </p>
            <div className="bg-dark-900/60 rounded-xl px-3 py-2">
              <p className="text-dark-500 text-xs mb-0.5">SHA-256 pool hash</p>
              <p className="text-indigo-300 font-mono text-[10px] break-all">{history.snapshot.ticketPoolHash}</p>
            </div>
            <a href={`/arena/verify?snapshotId=${history.snapshot.id}&hash=${encodeURIComponent(history.snapshot.ticketPoolHash)}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
              <ExternalLink className="w-3 h-3" /> Verify this snapshot
            </a>
          </div>
        )}

        {/* Activity log */}
        <ActivityLogSection eventId={eventId} />
      </div>
    </div>
  );
}

function ActivityLogSection({ eventId }: { eventId: string }) {
  const [entries, setEntries] = useState<Array<{
    seq: number; at: string; type: string; label: string; detail: string; proof: string | null;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
    fetch(`${BASE}/arena/events/${eventId}/activity-log`)
      .then((r) => r.json())
      .then((d: { entries: typeof entries }) => setEntries(d.entries ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [eventId]);

  return (
    <div className="rounded-2xl border border-dark-700 bg-dark-800/50 overflow-hidden">
      <div className="px-5 py-3 border-b border-dark-700 flex items-center gap-2">
        <Clock className="w-4 h-4 text-emerald-400" />
        <span className="text-xs font-black text-white uppercase tracking-widest">Full Transparency Log</span>
        <span className="ml-auto text-xs text-dark-500">{entries.length} actions</span>
      </div>
      <div className="divide-y divide-dark-700/50">
        {loading && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 text-brand-500 animate-spin" />
          </div>
        )}
        {!loading && entries.length === 0 && (
          <p className="text-dark-500 text-xs text-center py-8">No activity recorded</p>
        )}
        {entries.map((e) => (
          <div key={e.seq} className="px-5 py-3 flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5 w-5 flex justify-center">
              {LOG_ICONS[e.type] ?? <Clock className="w-3.5 h-3.5 text-dark-500" />}
            </div>
            <div className="flex-1 min-w-0 space-y-0.5">
              <p className="text-white text-xs font-semibold leading-tight">{e.label}</p>
              <p className="text-dark-400 text-xs leading-relaxed">{e.detail}</p>
              {e.proof && (
                <p className="text-dark-600 text-[10px] font-mono break-all">
                  🔐 {e.proof.length > 48 ? `${e.proof.slice(0, 24)}…${e.proof.slice(-12)}` : e.proof}
                </p>
              )}
            </div>
            <span className="text-dark-600 text-[10px] font-mono flex-shrink-0 mt-0.5">
              {new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
