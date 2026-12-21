'use client';
import { useEffect, useState, useRef } from 'react';
import {
  Radio, Calendar, CheckCircle2, Clock, Users, Ticket, ShieldCheck,
  Loader2, ExternalLink, Hash, XCircle, FlaskConical, Play, RotateCcw,
  Camera, UserCheck, Trophy, ChevronRight, ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { authApi, type DrawEvent, type PublicDrawResult, type DrawSnapshot } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

const DEMO_HASH = 'a3f8c2e1d94b7056f1e2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4';
const DEMO_STEPS = [
  {
    id: 1, icon: Camera, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/30',
    title: 'Ticket Pool Snapshot',
    desc: 'Before the draw, admin takes a SHA-256 snapshot of all paid ticket IDs. This freezes the eligible pool and creates a tamper-evident record.',
    detail: `SHA-256( "ticket-001,ticket-002,…" )\n= ${DEMO_HASH.slice(0, 32)}…\n\nPublished publicly so anyone can verify the pool was not changed.`,
  },
  {
    id: 2, icon: UserCheck, color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/30',
    title: 'Witness Approval',
    desc: 'At least one independent witness must be added and approved before the draw can proceed.',
    detail: 'Witness: Maria Santos (Legal Representative)\nStatus: ✅ APPROVED',
  },
  {
    id: 3, icon: ShieldCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30',
    title: 'Legal Authorization',
    desc: 'A legal authorization reference number is recorded. Without this, the system hard-blocks draw execution.',
    detail: 'Legal Auth Ref: AUTH-2025-MLW-001\nStatus: ✅ Recorded & locked',
  },
  {
    id: 4, icon: Play, color: 'text-brand-400', bg: 'bg-brand-500/10 border-brand-500/30',
    title: 'Draw Execution',
    desc: 'With all 3 gates satisfied, the draw executes. A winner is randomly selected from the frozen ticket pool.',
    detail: 'Pool: 500 tickets\nSelected index: 247\nWinning ticket: #247\nRaffle marked COMPLETED.',
  },
  {
    id: 5, icon: Trophy, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30',
    title: 'Result Published',
    desc: 'Admin publishes the result publicly. Anyone can verify the ticket pool hash matches the pre-draw snapshot.',
    detail: `Winner: J*** D***\nTicket: #247\nAuth Ref: AUTH-2025-MLW-001\n\nVerify hash:\n${DEMO_HASH}`,
  },
];

function DemoArena() {
  const [step, setStep]            = useState(0);
  const [running, setRunning]      = useState(false);
  const [autoPlay, setAutoPlay]    = useState(false);
  const [verifyInput, setVerify]   = useState('');
  const [verifyResult, setVResult] = useState<boolean | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (autoPlay && step < DEMO_STEPS.length) {
      timerRef.current = setTimeout(() => setStep((s) => s + 1), 3000);
    } else { setAutoPlay(false); }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [autoPlay, step]);

  function startDemo() { setStep(1); setRunning(true); setAutoPlay(true); setVResult(null); setVerify(''); }
  function reset() { setStep(0); setRunning(false); setAutoPlay(false); setVResult(null); setVerify(''); }
  function next() { if (step < DEMO_STEPS.length) setStep((s) => s + 1); }

  const current = step > 0 ? DEMO_STEPS[step - 1] : null;
  const done = step >= DEMO_STEPS.length;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl px-4 py-3">
        <FlaskConical className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-300 font-bold text-sm">DEMO MODE — Staff Training</p>
          <p className="text-amber-400/70 text-xs mt-0.5">Scripted walkthrough of the MyLuckyWheels draw process. No real data.</p>
        </div>
      </div>

      {!running && (
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <Radio className="w-7 h-7 text-brand-500" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white mb-2">How a MyLuckyWheels Draw Works</h2>
            <p className="text-dark-100 text-sm leading-relaxed">5 gated steps — from ticket snapshot to winner verification.</p>
          </div>
          {/* Step icons — 5 col on mobile */}
          <div className="grid grid-cols-5 gap-2 max-w-xs mx-auto">
            {DEMO_STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.id} className="flex flex-col items-center gap-1">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${s.bg}`}>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <p className="text-dark-500 text-[9px] text-center leading-tight">{s.id}</p>
                </div>
              );
            })}
          </div>
          <button onClick={startDemo} className="btn-primary w-full py-4 text-base">
            <Play className="w-5 h-5" /> Start Demo
          </button>
        </div>
      )}

      {running && (
        <>
          {/* Progress bar */}
          <div className="flex items-center gap-1">
            {DEMO_STEPS.map((s) => (
              <div key={s.id} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                s.id < step ? 'bg-brand-500' : s.id === step ? 'bg-brand-400 animate-pulse' : 'bg-dark-600'
              }`} />
            ))}
          </div>

          {current && (
            <div className={`bg-dark-800 border rounded-2xl p-5 space-y-4 ${current.bg}`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${current.bg}`}>
                  <current.icon className={`w-5 h-5 ${current.color}`} />
                </div>
                <div>
                  <p className={`text-xs font-bold uppercase tracking-widest ${current.color}`}>Step {current.id} of {DEMO_STEPS.length}</p>
                  <h3 className="text-white font-black text-base">{current.title}</h3>
                </div>
              </div>
              <p className="text-dark-100 text-sm leading-relaxed">{current.desc}</p>
              <pre className="bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-xs text-dark-100 font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {current.detail}
              </pre>

              {done && (
                <div className="space-y-2 pt-2 border-t border-dark-600">
                  <p className="text-dark-300 text-xs font-semibold">Try the verifier — paste the hash above:</p>
                  <div className="flex gap-2">
                    <input
                      value={verifyInput}
                      onChange={(e) => { setVerify(e.target.value); setVResult(null); }}
                      placeholder="Paste SHA-256 hash…"
                      className="flex-1 bg-dark-700 border border-dark-500 rounded-xl px-3 py-2.5 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                    <button
                      onClick={() => setVResult(verifyInput.trim() === DEMO_HASH)}
                      disabled={!verifyInput.trim()}
                      className="px-4 py-2.5 text-xs font-bold bg-brand-600 disabled:opacity-50 text-white rounded-xl touch-manipulation"
                    >Verify</button>
                  </div>
                  {verifyResult !== null && (
                    <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2.5 rounded-xl ${
                      verifyResult
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/10 border border-red-500/20 text-red-400'
                    }`}>
                      {verifyResult
                        ? <><ShieldCheck className="w-3.5 h-3.5" /> ✅ Hash matches — pool was not tampered with!</>
                        : <><XCircle className="w-3.5 h-3.5" /> Hash does not match</>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <button onClick={reset} className="flex items-center gap-2 text-sm text-dark-300 active:text-white transition-colors touch-manipulation">
              <RotateCcw className="w-4 h-4" /> Restart
            </button>
            {!done ? (
              <button onClick={next} className="btn-primary px-6 py-3 text-sm touch-manipulation">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" /> Complete!
              </div>
            )}
          </div>

          {/* Step list */}
          <div className="space-y-2">
            <p className="text-dark-400 text-xs uppercase tracking-widest font-semibold px-1">All Steps</p>
            {DEMO_STEPS.map((s) => {
              const Icon = s.icon;
              const state = s.id < step ? 'done' : s.id === step ? 'active' : 'pending';
              return (
                <button key={s.id} onClick={() => setStep(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all touch-manipulation ${
                    state === 'active'  ? `${s.bg}` :
                    state === 'done'   ? 'bg-dark-800 border-dark-600 opacity-70' :
                                         'bg-dark-800/50 border-dark-700 opacity-40'
                  }`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${state === 'done' ? 'bg-emerald-500/20' : s.bg}`}>
                    {state === 'done'
                      ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      : <Icon className={`w-4 h-4 ${s.color}`} />}
                  </div>
                  <p className={`text-sm font-semibold flex-1 ${state === 'active' ? 'text-white' : 'text-dark-200'}`}>{s.title}</p>
                  {state === 'active' && <Radio className="w-3 h-3 text-brand-400 animate-pulse flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const STATUS_BADGE: Record<string, string> = {
  SCHEDULED: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  LIVE:      'bg-red-500/10 text-red-400 border-red-500/20',
  COMPLETED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  CANCELLED: 'bg-dark-600 text-dark-200 border-dark-500',
};

function YouTubeEmbed({ videoId }: { videoId: string }) {
  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-dark-600">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`}
        title="MyLuckyWheels Live Draw"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 w-full h-full"
      />
    </div>
  );
}

function SnapshotVerifier({ snapshotId, recordedHash, ticketCount, participantCount, takenAt }: {
  snapshotId: string; recordedHash: string; ticketCount: number; participantCount: number; takenAt: string;
}) {
  const [input, setInput]     = useState('');
  const [result, setResult]   = useState<{ match: boolean } | null>(null);
  const [checking, setChecking] = useState(false);
  const [open, setOpen]       = useState(false);

  async function verify() {
    if (!input.trim()) return;
    setChecking(true);
    try { const res = await authApi.verifySnapshot(snapshotId, input.trim()); setResult(res); }
    catch { setResult({ match: false }); }
    finally { setChecking(false); }
  }

  return (
    <div className="mt-3 rounded-2xl border border-dark-600 bg-dark-800 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-4 py-3 touch-manipulation"
      >
        <Hash className="w-4 h-4 text-brand-400 flex-shrink-0" />
        <span className="text-white text-sm font-bold flex-1 text-left">Verify Ticket Pool</span>
        <ChevronDown className={`w-4 h-4 text-dark-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-dark-700">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 pt-3 text-xs">
            {[['Tickets', ticketCount], ['Participants', participantCount], ['Taken', formatDate(takenAt)]].map(([l, v]) => (
              <div key={String(l)} className="bg-dark-700 rounded-xl p-2.5 text-center">
                <p className="text-dark-400 text-[10px]">{l}</p>
                <p className="text-white font-bold text-xs mt-0.5 truncate">{v}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-dark-400 text-xs mb-1">Recorded SHA-256 hash</p>
            <p className="font-mono text-[10px] text-brand-300 break-all bg-dark-700 rounded-xl px-3 py-2 select-all leading-relaxed">{recordedHash}</p>
          </div>
          <div className="space-y-2">
            <input value={input} onChange={(e) => { setInput(e.target.value); setResult(null); }}
              placeholder="Paste SHA-256 hash to verify…"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-3 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500" />
            <button onClick={verify} disabled={checking || !input.trim()}
              className="w-full py-3 text-sm font-bold bg-brand-600 disabled:opacity-50 text-white rounded-xl touch-manipulation min-h-[48px]">
              {checking ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Verify Hash'}
            </button>
            {result && (
              <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2.5 rounded-xl ${result.match ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
                {result.match ? <><ShieldCheck className="w-3.5 h-3.5" /> Hash matches — pool is unmodified</> : <><XCircle className="w-3.5 h-3.5" /> Hash does not match</>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DrawResultCard({ result, snapshot }: { result: PublicDrawResult; snapshot?: DrawSnapshot }) {
  return (
    <div className="bg-brand-500/5 border border-brand-500/20 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="w-5 h-5 text-brand-500" />
        <h3 className="text-white font-bold text-sm">Draw Result</h3>
        {result.verificationStatus === 'VERIFIED' && (
          <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified
          </span>
        )}
      </div>
      <div className="space-y-0">
        {[
          ['Raffle', result.raffleTitle],
          ['Prize', result.prizeDescription],
          ['Winner', result.winnerName],
          ['Winning Ticket', `#${result.winningTicketNumber}`],
          ['Drawn At', formatDate(result.drawnAt)],
          ['Auth Ref', result.mechanicRef ?? '—'],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between py-2.5 border-b border-dark-700 last:border-0">
            <span className="text-dark-300 text-sm">{label}</span>
            <span className="text-white font-semibold text-sm text-right max-w-[55%] truncate">{value}</span>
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
  const [result, setResult]     = useState<PublicDrawResult | null>(null);
  const [snapshot, setSnapshot] = useState<DrawSnapshot | null>(null);

  useEffect(() => {
    if (event.status === 'COMPLETED') {
      authApi.getPublicResult(event.raffleId).then(setResult).catch(() => {});
      authApi.getDrawEvent(event.id).then((ev) => {
        const s = ev.snapshots?.[0]; if (s) setSnapshot(s);
      }).catch(() => {});
    }
  }, [event.raffleId, event.id, event.status]);

  const isLive = event.status === 'LIVE';

  return (
    <div className={`bg-dark-800 border rounded-2xl overflow-hidden ${isLive ? 'border-red-500/40' : 'border-dark-600'}`}>
      {/* Card header */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_BADGE[event.status]}`}>
              {isLive && <Radio className="w-3 h-3 animate-pulse" />}{event.status}
            </span>
            <h2 className="text-base font-black text-white mt-2 leading-tight">{event.title}</h2>
            {event.description && <p className="text-dark-300 text-sm mt-1 leading-relaxed">{event.description}</p>}
          </div>
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-dark-300">
          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-brand-500" />{formatDate(event.scheduledAt)}</span>
          {event.raffle && (
            <span className="flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5 text-purple-400" />{event.raffle.soldTickets}/{event.raffle.maxTickets} tickets</span>
          )}
          {(event.witnesses?.filter((w) => w.status === 'APPROVED').length ?? 0) > 0 && (
            <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-emerald-400" />{event.witnesses!.filter((w) => w.status === 'APPROVED').length} witness</span>
          )}
          {event.mechanic && (
            <span className="flex items-center gap-1.5 text-emerald-400"><ShieldCheck className="w-3.5 h-3.5" />Authorized</span>
          )}
        </div>

        {/* LIVE CTA */}
        {isLive && (
          <Link
            href={`/arena/live/${event.id}`}
            className="flex items-center justify-center gap-2 w-full bg-red-500 text-white font-black py-4 rounded-2xl text-base shadow-lg shadow-red-500/30 active:bg-red-600 touch-manipulation min-h-[56px]"
          >
            <Radio className="w-5 h-5 animate-pulse" /> Watch Live Now
          </Link>
        )}
      </div>

      {/* YouTube embed */}
      {event.youtubeVideoId && (
        <div className="px-4 pb-4">
          <YouTubeEmbed videoId={event.youtubeVideoId} />
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="px-4 pb-4">
          <DrawResultCard result={result} snapshot={snapshot ?? undefined} />
        </div>
      )}
      {event.status === 'COMPLETED' && !result && (
        <p className="text-dark-400 text-sm text-center pb-4">Result pending publication.</p>
      )}
    </div>
  );
}

export default function ArenaPage() {
  const [events, setEvents]     = useState<DrawEvent[]>([]);
  const [loading, setLoading]   = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    authApi.getArenaDemoMode().then((r) => setDemoMode(r.enabled)).catch(() => {});
    authApi.listDrawEvents().then(setEvents).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const live      = events.filter((e) => e.status === 'LIVE');
  const upcoming  = events.filter((e) => e.status === 'SCHEDULED');
  const completed = events.filter((e) => e.status === 'COMPLETED');

  return (
    <div className="min-h-screen bg-dark-900">
      <div className="max-w-2xl mx-auto px-4 py-5 pb-28 space-y-5">

        {/* Header */}
        <div className="text-center space-y-2 pt-2">
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold border ${
            demoMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            {demoMode ? <FlaskConical className="w-4 h-4" /> : <Radio className="w-4 h-4 animate-pulse" />}
            {demoMode ? 'Demo Mode' : 'Live Arena'}
          </div>
          <h1 className="text-3xl font-black text-white">MyLuckyWheels Draw Arena</h1>
          <p className="text-dark-200 text-sm leading-relaxed px-4">
            {demoMode
              ? 'Staff training mode — see exactly how a live draw works.'
              : 'Watch live draws, verify results, and track your winning tickets.'}
          </p>
          {!demoMode && (
            <Link href="/arena/calendar"
              className="inline-flex items-center gap-1.5 text-sm text-brand-400 active:text-brand-300 touch-manipulation">
              <Calendar className="w-4 h-4" /> Full event calendar <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>

        {demoMode ? (
          <DemoArena />
        ) : loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        ) : (
          <>
            {/* LIVE — pinned at top with red glow */}
            {live.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <h2 className="text-base font-black text-red-400 uppercase tracking-wide">Live Now</h2>
                </div>
                {live.map((e) => <EventCard key={e.id} event={e} />)}
              </section>
            )}

            {upcoming.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">Upcoming Draws</h2>
                {upcoming.map((e) => <EventCard key={e.id} event={e} />)}
              </section>
            )}

            {completed.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-dark-200">Past Draws</h2>
                {completed.map((e) => <EventCard key={e.id} event={e} />)}
              </section>
            )}

            {events.length === 0 && (
              <div className="text-center py-20 space-y-3">
                <Radio className="w-12 h-12 text-dark-600 mx-auto" />
                <p className="text-dark-300">No draw events scheduled yet.</p>
                <p className="text-dark-500 text-sm">Check back soon!</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
