'use client';
import { useEffect, useState } from 'react';
import { Radio, Calendar, CheckCircle2, Clock, Users, Ticket, ShieldCheck, Loader2, ExternalLink, Hash, XCircle } from 'lucide-react';
import Link from 'next/link';
import { authApi, type DrawEvent, type PublicDrawResult, type DrawSnapshot } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

const STATUS_BADGE: Record<string, string> = {
  SCHEDULED: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  LIVE:      'bg-red-500/10 text-red-400 border-red-500/20 animate-pulse',
  COMPLETED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  CANCELLED: 'bg-dark-600 text-dark-200 border-dark-500',
};

function YouTubeEmbed({ videoId }: { videoId: string }) {
  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-dark-600">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`}
        title="BYS Live Draw"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 w-full h-full"
      />
    </div>
  );
}

function SnapshotVerifier({ snapshotId, recordedHash, ticketCount, participantCount, takenAt }: {
  snapshotId: string;
  recordedHash: string;
  ticketCount: number;
  participantCount: number;
  takenAt: string;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<{ match: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  async function verify() {
    if (!input.trim()) return;
    setChecking(true);
    try {
      const res = await authApi.verifySnapshot(snapshotId, input.trim());
      setResult(res);
    } catch { setResult({ match: false }); }
    finally { setChecking(false); }
  }

  return (
    <div className="mt-4 rounded-xl border border-dark-500 bg-dark-800 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Hash className="w-4 h-4 text-brand-400" />
        <h4 className="text-white text-sm font-bold">Verify Ticket Pool</h4>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-dark-700 rounded-lg p-2.5">
          <p className="text-dark-300">Tickets in pool</p>
          <p className="text-white font-bold text-base">{ticketCount}</p>
        </div>
        <div className="bg-dark-700 rounded-lg p-2.5">
          <p className="text-dark-300">Participants</p>
          <p className="text-white font-bold text-base">{participantCount}</p>
        </div>
        <div className="bg-dark-700 rounded-lg p-2.5">
          <p className="text-dark-300">Snapshot taken</p>
          <p className="text-white font-bold text-[11px]">{formatDate(takenAt)}</p>
        </div>
      </div>
      <div>
        <p className="text-dark-300 text-xs mb-1">Recorded SHA-256 hash</p>
        <p className="font-mono text-[10px] text-brand-300 break-all bg-dark-700 rounded-lg px-3 py-2 select-all">{recordedHash}</p>
      </div>
      <div className="space-y-2">
        <p className="text-dark-300 text-xs">Paste a hash to verify it matches the recorded pool:</p>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            placeholder="Paste SHA-256 hash…"
            className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <button
            onClick={verify}
            disabled={checking || !input.trim()}
            className="px-3 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
          </button>
        </div>
        {result && (
          <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg ${
            result.match
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}>
            {result.match
              ? <><ShieldCheck className="w-3.5 h-3.5" /> Hash matches — ticket pool is unmodified</>  
              : <><XCircle className="w-3.5 h-3.5" /> Hash does not match</>}
          </div>
        )}
      </div>
    </div>
  );
}

function DrawResultCard({ result, snapshot }: { result: PublicDrawResult; snapshot?: DrawSnapshot }) {
  return (
    <div className="card p-6 border-brand-500/30 bg-brand-500/5">
      <div className="flex items-center gap-2 mb-4">
        <CheckCircle2 className="w-5 h-5 text-brand-500" />
        <h3 className="text-white font-bold">Draw Result</h3>
        {result.verificationStatus === 'VERIFIED' && (
          <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified
          </span>
        )}
      </div>
      <div className="space-y-2 text-sm">
        {[
          ['Raffle',         result.raffleTitle],
          ['Prize',          result.prizeDescription],
          ['Winner',         result.winnerName],
          ['Winning Ticket', `#${result.winningTicketNumber}`],
          ['Drawn At',       formatDate(result.drawnAt)],
          ['Published',      formatDate(result.resultPublishedAt)],
          ['Auth Ref',       result.mechanicRef ?? '—'],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between py-1.5 border-b border-dark-600 last:border-0">
            <span className="text-dark-200">{label}</span>
            <span className="text-white font-medium">{value}</span>
          </div>
        ))}
      </div>
      {snapshot && (
        <SnapshotVerifier
          snapshotId={snapshot.id}
          recordedHash={snapshot.ticketPoolHash}
          ticketCount={snapshot.ticketCount}
          participantCount={snapshot.participantCount}
          takenAt={snapshot.createdAt}
        />
      )}
    </div>
  );
}

function EventCard({ event }: { event: DrawEvent }) {
  const [result, setResult] = useState<PublicDrawResult | null>(null);
  const [snapshot, setSnapshot] = useState<DrawSnapshot | null>(null);

  useEffect(() => {
    if (event.status === 'COMPLETED') {
      authApi.getPublicResult(event.raffleId).then(setResult).catch(() => {});
      authApi.getDrawEvent(event.id).then((ev) => {
        const latest = ev.snapshots?.[0];
        if (latest) setSnapshot(latest);
      }).catch(() => {});
    }
  }, [event.raffleId, event.id, event.status]);

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGE[event.status]}`}>
            {event.status === 'LIVE' && <Radio className="w-3 h-3" />}
            {event.status}
          </span>
          <h2 className="text-xl font-black text-white mt-2">{event.title}</h2>
          {event.description && <p className="text-dark-100 text-sm mt-1">{event.description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div className="flex items-center gap-2 text-dark-100">
          <Clock className="w-4 h-4 text-brand-500 flex-shrink-0" />
          {formatDate(event.scheduledAt)}
        </div>
        {event.raffle && (
          <>
            <div className="flex items-center gap-2 text-dark-100">
              <Ticket className="w-4 h-4 text-purple-400 flex-shrink-0" />
              {event.raffle.soldTickets}/{event.raffle.maxTickets} tickets
            </div>
            <div className="flex items-center gap-2 text-dark-100">
              <Users className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              {event.witnesses?.filter((w) => w.status === 'APPROVED').length ?? 0} witnesses
            </div>
          </>
        )}
        {event.mechanic && (
          <div className="flex items-center gap-2 text-emerald-400 text-xs">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            Authorized
          </div>
        )}
      </div>

      {event.youtubeVideoId && (
        <YouTubeEmbed videoId={event.youtubeVideoId} />
      )}

      {result && <DrawResultCard result={result} snapshot={snapshot ?? undefined} />}

      {event.status === 'COMPLETED' && !result && (
        <p className="text-dark-200 text-sm text-center py-2">Result pending publication.</p>
      )}
    </div>
  );
}

export default function ArenaPage() {
  const [events, setEvents] = useState<DrawEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi.listDrawEvents().then(setEvents).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const live      = events.filter((e) => e.status === 'LIVE');
  const upcoming  = events.filter((e) => e.status === 'SCHEDULED');
  const completed = events.filter((e) => e.status === 'COMPLETED');

  return (
    <div className="min-h-screen bg-dark-900">
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-semibold">
            <Radio className="w-4 h-4" /> Live Arena
          </div>
          <h1 className="text-4xl font-black text-white">BYS Draw Arena</h1>
          <p className="text-dark-100 max-w-xl mx-auto">
            Watch live draws, verify results, and track your winning tickets — all in one place.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/arena/calendar" className="inline-flex items-center gap-2 text-sm text-brand-400 hover:text-brand-300 transition-colors">
              <Calendar className="w-4 h-4" /> View full event calendar
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link href="/arena/verify" className="inline-flex items-center gap-2 text-sm text-brand-400 hover:text-brand-300 transition-colors">
              <ShieldCheck className="w-4 h-4" /> Verify a draw snapshot
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        ) : (
          <>
            {live.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-red-400 mb-4 flex items-center gap-2">
                  <Radio className="w-4 h-4 animate-pulse" /> Live Now
                </h2>
                <div className="space-y-6">{live.map((e) => <EventCard key={e.id} event={e} />)}</div>
              </section>
            )}

            {upcoming.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-white mb-4">Upcoming Draws</h2>
                <div className="space-y-6">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
              </section>
            )}

            {completed.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-dark-100 mb-4">Past Draws</h2>
                <div className="space-y-6">{completed.map((e) => <EventCard key={e.id} event={e} />)}</div>
              </section>
            )}

            {events.length === 0 && (
              <div className="text-center py-20 text-dark-200">
                No draw events scheduled yet. Check back soon.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
