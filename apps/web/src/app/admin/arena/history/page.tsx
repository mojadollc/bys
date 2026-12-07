'use client';

import { useEffect, useState } from 'react';
import { Trophy, Loader2, ShieldCheck, Calendar, UserCheck, FileText, Hash, Key } from 'lucide-react';
import Link from 'next/link';
import { adminApi, type DrawHistory } from '@/lib/auth/admin-api';
import { authApi } from '@/lib/auth/api';

function pad(n: number) { return String(n).padStart(4, '0'); }

function HistoryPage() {
  const [events, setEvents] = useState<DrawHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setLoading(true);
    try {
      const events = await adminApi.listDrawEvents();
      const histories = await Promise.all(
        events
          .filter(e => e.status === 'COMPLETED' || e.status === 'LIVE')
          .map(async (e) => {
            try {
              return await adminApi.getDrawHistory(e.id);
            } catch {
              return null;
            }
          })
      );
      setEvents(histories.filter((h): h is DrawHistory => h !== null));
    } catch {
      // Fallback: just show events without history details
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  const STATUS_STYLES: Record<string, string> = {
    SCHEDULED: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    LIVE: 'bg-red-500/15 text-red-300 border-red-500/30',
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

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Draw History</h1>
          <p className="text-xs text-gray-500 mt-0.5">Complete audit trail of all draws</p>
        </div>
        <button
          onClick={loadHistory}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          Refresh
        </button>
      </div>

      {loading && events.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-600">
          <FileText className="w-10 h-10" />
          <p className="text-sm">No draw history yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <div key={event.drawEventId} className="rounded-2xl border border-gray-700 bg-gray-800/50 overflow-hidden">
              {/* Event Header */}
              <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <StatusBadge status={event.status} />
                  <div>
                    <p className="text-white font-semibold text-sm">{event.raffleTitle}</p>
                    <p className="text-gray-500 text-xs mt-0.5 flex items-center gap-2">
                      <Calendar className="w-3 h-3" />
                      {new Date(event.scheduledAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/arena/live/${event.drawEventId}`}
                    target="_blank"
                    className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-3 py-1.5 rounded-lg hover:bg-indigo-500/20 transition-colors"
                  >
                    <FileText className="w-3 h-3" /> View Arena
                  </Link>
                </div>
              </div>

              {/* Event Details */}
              <div className="p-4 space-y-4">
                {/* Compliance Gates */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <FileText className="w-3 h-3" /> Snapshot
                    </div>
                    {event.snapshot ? (
                      <div className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5">
                        <p className="text-emerald-400 text-xs font-bold">{event.snapshot.ticketCount} tickets</p>
                        <p className="text-gray-600 text-[10px] font-mono mt-0.5 truncate">
                          {event.snapshot.ticketPoolHash.slice(0, 24)}...
                        </p>
                      </div>
                    ) : (
                      <p className="text-gray-600 text-xs">Not taken</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <UserCheck className="w-3 h-3" /> Witnesses
                    </div>
                    {event.witnesses && event.witnesses.length > 0 ? (
                      <div className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5">
                        <p className="text-emerald-400 text-xs font-bold">{event.witnesses.length} approved</p>
                        {event.witnesses.slice(0, 2).map((w, i) => (
                          <p key={i} className="text-gray-600 text-[10px] truncate">{w.witnessName}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-xs">None</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <ShieldCheck className="w-3 h-3" /> Legal Auth
                    </div>
                    {event.mechanic ? (
                      <div className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5">
                        <p className="text-emerald-400 text-xs font-bold">{event.mechanic.legalAuthRef}</p>
                        <p className="text-gray-600 text-[10px] truncate">{event.mechanic.mechanicDesc}</p>
                      </div>
                    ) : (
                      <p className="text-gray-600 text-xs">Not recorded</p>
                    )}
                  </div>
                </div>

                {/* Prizes */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Prizes</p>
                  {event.prizes.map((prize) => (
                    <div key={prize.prizeIndex} className="bg-gray-900/50 border border-gray-700 rounded-xl p-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-white font-semibold text-sm">{prize.prizeLabel}</p>
                        {prize.pick ? (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            {prize.pick.isRevealed ? '✅ Revealed' : '🎯 Selected'}
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">
                            Waiting
                          </span>
                        )}
                      </div>
                      {prize.pick ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs">
                            <Hash className="w-3 h-3 text-gray-500" />
                            <span className="text-gray-500">Ticket:</span>
                            <span className="text-white font-mono">#{String(prize.pick.ticketNumber ?? 0).padStart(4, '0')}</span>
                          </div>
                          {prize.pick.winnerName && (
                            <div className="flex items-center gap-2 text-xs">
                              <UserCheck className="w-3 h-3 text-gray-500" />
                              <span className="text-gray-500">Winner:</span>
                              <span className="text-white truncate">{prize.pick.winnerName}</span>
                            </div>
                          )}
                          {prize.pick.eligibleCount && (
                            <div className="flex items-center gap-2 text-xs">
                              <FileText className="w-3 h-3 text-gray-500" />
                              <span className="text-gray-500">Eligible:</span>
                              <span className="text-white">{prize.pick.eligibleCount}</span>
                            </div>
                          )}
                          {prize.pick.shuffleHash && (
                            <div className="flex items-center gap-2 text-xs">
                              <Hash className="w-3 h-3 text-gray-500" />
                              <span className="text-gray-500">Shuffle Hash:</span>
                              <span className="text-gray-400 font-mono truncate">{prize.pick.shuffleHash.slice(0, 24)}...</span>
                            </div>
                          )}
                          {prize.pick.idempotencyKey && (
                            <div className="flex items-center gap-2 text-xs">
                              <Key className="w-3 h-3 text-gray-500" />
                              <span className="text-gray-500">Idempotency:</span>
                              <span className="text-gray-400 font-mono truncate">{prize.pick.idempotencyKey.slice(0, 24)}...</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-gray-600 text-xs">No winner selected yet</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HistoryPage;
