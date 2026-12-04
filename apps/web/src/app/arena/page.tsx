'use client';
import { useEffect, useState, useRef } from 'react';
import {
  Radio, Calendar, CheckCircle2, Clock, Users, Ticket, ShieldCheck,
  Loader2, ExternalLink, Hash, XCircle, FlaskConical, Play, RotateCcw,
  Camera, UserCheck, Trophy, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { authApi, type DrawEvent, type PublicDrawResult, type DrawSnapshot } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

// ── Demo data ─────────────────────────────────────────────────────────────────

const DEMO_HASH = 'a3f8c2e1d94b7056f1e2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4';
const DEMO_STEPS = [
  {
    id: 1,
    icon: Camera,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10 border-indigo-500/30',
    title: 'Step 1 — Ticket Pool Snapshot',
    desc: 'Before the draw, admin takes a SHA-256 snapshot of all paid ticket IDs. This freezes the eligible pool and creates a tamper-evident record.',
    detail: `The system collects all PAID ticket IDs, sorts them, and hashes them:\n\nSHA-256( "ticket-001,ticket-002,ticket-003,…" )\n= ${DEMO_HASH.slice(0, 32)}…\n\nThis hash is published publicly so anyone can verify the pool was not changed after this point.`,
  },
  {
    id: 2,
    icon: UserCheck,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10 border-violet-500/30',
    title: 'Step 2 — Witness Approval',
    desc: 'At least one independent witness must be added and approved before the draw can proceed. Their identity is hashed and recorded.',
    detail: 'Witness: Maria Santos (Legal Representative)\nSignature hash: sha256("Maria Santos:draw-event-id:2025-01-15T10:00:00Z")\n= 7f3a9b2c…\n\nStatus: ✅ APPROVED',
  },
  {
    id: 3,
    icon: ShieldCheck,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    title: 'Step 3 — Legal Authorization',
    desc: 'A legal authorization reference number is recorded. Without this, the system hard-blocks draw execution.',
    detail: 'Legal Auth Ref: AUTH-2025-BYS-001\nDraw Method: Random selection from verified paid ticket pool using cryptographically seeded Math.random()\n\nStatus: ✅ Recorded & locked',
  },
  {
    id: 4,
    icon: Play,
    color: 'text-brand-400',
    bg: 'bg-brand-500/10 border-brand-500/30',
    title: 'Step 4 — Draw Execution',
    desc: 'With all 3 gates satisfied, the draw executes. A winner is randomly selected from the frozen ticket pool.',
    detail: 'Pool size: 500 tickets\nAlgorithm: tickets[Math.floor(Math.random() * 500)]\nSelected index: 247\n\nWinning ticket: #247\nWinner: J*** D***\n\nRaffle marked COMPLETED. Winner notified instantly.',
  },
  {
    id: 5,
    icon: Trophy,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
    title: 'Step 5 — Result Published & Verified',
    desc: 'Admin publishes the result publicly. Anyone can verify the ticket pool hash matches the pre-draw snapshot.',
    detail: `Published result:\n• Raffle: BYS December Draw 2025\n• Prize: 2025 Honda Civic RS\n• Winner: J*** D***\n• Winning Ticket: #247\n• Auth Ref: AUTH-2025-BYS-001\n\nVerification: Paste the hash below to confirm the pool was not tampered with:\n${DEMO_HASH}`,
  },
];

// ── Demo Mode UI ──────────────────────────────────────────────────────────────

function DemoArena() {
  const [step, setStep]           = useState(0);   // 0 = intro, 1-5 = steps
  const [running, setRunning]     = useState(false);
  const [autoPlay, setAutoPlay]   = useState(false);
  const [verifyInput, setVerify]  = useState('');
  const [verifyResult, setVResult] = useState<boolean | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (autoPlay && step < DEMO_STEPS.length) {
      timerRef.current = setTimeout(() => setStep((s) => s + 1), 3000);
    } else {
      setAutoPlay(false);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [autoPlay, step]);

  function startDemo() {
    setStep(1); setRunning(true); setAutoPlay(true); setVResult(null); setVerify('');
  }
  function reset() {
    setStep(0); setRunning(false); setAutoPlay(false); setVResult(null); setVerify('');
  }
  function next() {
    if (step < DEMO_STEPS.length) setStep((s) => s + 1);
  }

  const current = step > 0 ? DEMO_STEPS[step - 1] : null;
  const done = step >= DEMO_STEPS.length;

  return (
    <div className="space-y-6">
      {/* Demo banner */}
      <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
        <FlaskConical className="w-5 h-5 text-amber-400 flex-shrink-0" />
        <div>
          <p className="text-amber-300 font-bold text-sm">DEMO MODE — Staff Training</p>
          <p className="text-amber-400/70 text-xs">This is a scripted demonstration of how the BYS draw process works. No real data is used.</p>
        </div>
      </div>

      {/* Intro */}
      {!running && (
        <div className="card p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <Radio className="w-8 h-8 text-brand-500" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white mb-2">BYS Draw Arena — How It Works</h2>
            <p className="text-dark-100 max-w-lg mx-auto text-sm leading-relaxed">
              This demo walks through all 5 steps of a live raffle draw — from ticket pool snapshot to winner verification.
              Each step is gated and audited to ensure fairness and transparency.
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 max-w-lg mx-auto">
            {DEMO_STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.id} className="flex flex-col items-center gap-1.5">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${s.bg}`}>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <p className="text-dark-400 text-[9px] text-center leading-tight">{s.title.split('—')[1]?.trim()}</p>
                </div>
              );
            })}
          </div>
          <button onClick={startDemo} className="btn-primary px-8 py-3 mx-auto">
            <Play className="w-4 h-4" /> Start Demo
          </button>
        </div>
      )}

      {/* Step progress bar */}
      {running && (
        <div className="flex items-center gap-1">
          {DEMO_STEPS.map((s) => (
            <div
              key={s.id}
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                s.id < step ? 'bg-brand-500' : s.id === step ? 'bg-brand-400 animate-pulse' : 'bg-dark-600'
              }`}
            />
          ))}
        </div>
      )}

      {/* Current step card */}
      {running && current && (
        <div className={`card p-6 border ${current.bg} space-y-4`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${current.bg}`}>
              <current.icon className={`w-5 h-5 ${current.color}`} />
            </div>
            <div>
              <p className={`text-xs font-bold uppercase tracking-widest ${current.color}`}>Step {current.id} of {DEMO_STEPS.length}</p>
              <h3 className="text-white font-black text-lg">{current.title.split('—')[1]?.trim()}</h3>
            </div>
          </div>
          <p className="text-dark-100 text-sm leading-relaxed">{current.desc}</p>
          <pre className="bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-xs text-dark-100 font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {current.detail}
          </pre>

          {/* Hash verifier on last step */}
          {done && (
            <div className="space-y-2 pt-2 border-t border-dark-600">
              <p className="text-dark-300 text-xs font-semibold">Try the verifier — paste the hash above:</p>
              <div className="flex gap-2">
                <input
                  value={verifyInput}
                  onChange={(e) => { setVerify(e.target.value); setVResult(null); }}
                  placeholder="Paste SHA-256 hash…"
                  className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <button
                  onClick={() => setVResult(verifyInput.trim() === DEMO_HASH)}
                  disabled={!verifyInput.trim()}
                  className="px-3 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg"
                >
                  Verify
                </button>
              </div>
              {verifyResult !== null && (
                <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg ${
                  verifyResult
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border border-red-500/20 text-red-400'
                }`}>
                  {verifyResult
                    ? <><ShieldCheck className="w-3.5 h-3.5" /> ✅ Hash matches — pool was not tampered with!</>
                    : <><XCircle className="w-3.5 h-3.5" /> Hash does not match — try copying the full hash above</>}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      {running && (
        <div className="flex items-center justify-between">
          <button onClick={reset} className="flex items-center gap-2 text-sm text-dark-300 hover:text-white transition-colors">
            <RotateCcw className="w-4 h-4" /> Restart Demo
          </button>
          {!done ? (
            <button onClick={next} className="btn-primary px-6 py-2.5 text-sm">
              Next Step <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Demo Complete!
            </div>
          )}
        </div>
      )}

      {/* Step list overview */}
      {running && (
        <div className="space-y-2">
          <p className="text-dark-400 text-xs uppercase tracking-widest font-semibold">All Steps</p>
          {DEMO_STEPS.map((s) => {
            const Icon = s.icon;
            const state = s.id < step ? 'done' : s.id === step ? 'active' : 'pending';
            return (
              <button
                key={s.id}
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all ${
                  state === 'active'  ? `${s.bg} border-opacity-60` :
                  state === 'done'   ? 'bg-dark-800 border-dark-600 opacity-70' :
                                       'bg-dark-800/50 border-dark-700 opacity-40'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  state === 'done' ? 'bg-emerald-500/20' : s.bg
                }`}>
                  {state === 'done'
                    ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    : <Icon className={`w-3.5 h-3.5 ${s.color}`} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-semibold ${state === 'active' ? 'text-white' : 'text-dark-200'}`}>{s.title}</p>
                </div>
                {state === 'active' && <Radio className="w-3 h-3 text-brand-400 animate-pulse flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Live Mode components (unchanged) ─────────────────────────────────────────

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
  snapshotId: string; recordedHash: string; ticketCount: number; participantCount: number; takenAt: string;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<{ match: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  async function verify() {
    if (!input.trim()) return;
    setChecking(true);
    try { const res = await authApi.verifySnapshot(snapshotId, input.trim()); setResult(res); }
    catch { setResult({ match: false }); }
    finally { setChecking(false); }
  }

  return (
    <div className="mt-4 rounded-xl border border-dark-500 bg-dark-800 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Hash className="w-4 h-4 text-brand-400" />
        <h4 className="text-white text-sm font-bold">Verify Ticket Pool</h4>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        {[['Tickets in pool', ticketCount], ['Participants', participantCount], ['Snapshot taken', formatDate(takenAt)]].map(([l, v]) => (
          <div key={String(l)} className="bg-dark-700 rounded-lg p-2.5">
            <p className="text-dark-300">{l}</p>
            <p className="text-white font-bold text-[11px]">{v}</p>
          </div>
        ))}
      </div>
      <div>
        <p className="text-dark-300 text-xs mb-1">Recorded SHA-256 hash</p>
        <p className="font-mono text-[10px] text-brand-300 break-all bg-dark-700 rounded-lg px-3 py-2 select-all">{recordedHash}</p>
      </div>
      <div className="space-y-2">
        <p className="text-dark-300 text-xs">Paste a hash to verify it matches the recorded pool:</p>
        <div className="flex gap-2">
          <input value={input} onChange={(e) => { setInput(e.target.value); setResult(null); }}
            placeholder="Paste SHA-256 hash…"
            className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500" />
          <button onClick={verify} disabled={checking || !input.trim()}
            className="px-3 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg transition-colors">
            {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
          </button>
        </div>
        {result && (
          <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg ${result.match ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
            {result.match ? <><ShieldCheck className="w-3.5 h-3.5" /> Hash matches — ticket pool is unmodified</> : <><XCircle className="w-3.5 h-3.5" /> Hash does not match</>}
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
        {[['Raffle', result.raffleTitle], ['Prize', result.prizeDescription], ['Winner', result.winnerName],
          ['Winning Ticket', `#${result.winningTicketNumber}`], ['Drawn At', formatDate(result.drawnAt)],
          ['Published', formatDate(result.resultPublishedAt)], ['Auth Ref', result.mechanicRef ?? '—'],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between py-1.5 border-b border-dark-600 last:border-0">
            <span className="text-dark-200">{label}</span>
            <span className="text-white font-medium">{value}</span>
          </div>
        ))}
      </div>
      {snapshot && <SnapshotVerifier snapshotId={snapshot.id} recordedHash={snapshot.ticketPoolHash} ticketCount={snapshot.ticketCount} participantCount={snapshot.participantCount} takenAt={snapshot.createdAt} />}
    </div>
  );
}

function EventCard({ event }: { event: DrawEvent }) {
  const [result, setResult] = useState<PublicDrawResult | null>(null);
  const [snapshot, setSnapshot] = useState<DrawSnapshot | null>(null);

  useEffect(() => {
    if (event.status === 'COMPLETED') {
      authApi.getPublicResult(event.raffleId).then(setResult).catch(() => {});
      authApi.getDrawEvent(event.id).then((ev) => { const s = ev.snapshots?.[0]; if (s) setSnapshot(s); }).catch(() => {});
    }
  }, [event.raffleId, event.id, event.status]);

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGE[event.status]}`}>
            {event.status === 'LIVE' && <Radio className="w-3 h-3" />}{event.status}
          </span>
          <h2 className="text-xl font-black text-white mt-2">{event.title}</h2>
          {event.description && <p className="text-dark-100 text-sm mt-1">{event.description}</p>}
        </div>
        {event.status === 'LIVE' && (
          <Link
            href={`/arena/live/${event.id}`}
            className="flex-shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500 text-white text-sm font-black shadow-lg shadow-red-500/30 active:bg-red-600 touch-manipulation"
          >
            <Radio className="w-4 h-4 animate-pulse" /> Watch Live
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div className="flex items-center gap-2 text-dark-100"><Clock className="w-4 h-4 text-brand-500 flex-shrink-0" />{formatDate(event.scheduledAt)}</div>
        {event.raffle && (<>
          <div className="flex items-center gap-2 text-dark-100"><Ticket className="w-4 h-4 text-purple-400 flex-shrink-0" />{event.raffle.soldTickets}/{event.raffle.maxTickets} tickets</div>
          <div className="flex items-center gap-2 text-dark-100"><Users className="w-4 h-4 text-emerald-400 flex-shrink-0" />{event.witnesses?.filter((w) => w.status === 'APPROVED').length ?? 0} witnesses</div>
        </>)}
        {event.mechanic && <div className="flex items-center gap-2 text-emerald-400 text-xs"><ShieldCheck className="w-4 h-4 flex-shrink-0" />Authorized</div>}
      </div>
      {event.youtubeVideoId && <YouTubeEmbed videoId={event.youtubeVideoId} />}
      {result && <DrawResultCard result={result} snapshot={snapshot ?? undefined} />}
      {event.status === 'COMPLETED' && !result && <p className="text-dark-200 text-sm text-center py-2">Result pending publication.</p>}
      {event.status === 'LIVE' && (
        <Link
          href={`/arena/live/${event.id}`}
          className="w-full flex items-center justify-center gap-2 bg-red-500 text-white font-black py-4 rounded-2xl text-base shadow-lg shadow-red-500/30 active:bg-red-600 touch-manipulation"
        >
          <Radio className="w-5 h-5 animate-pulse" /> Open Live Draw Arena
        </Link>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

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
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold border ${
            demoMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-brand-500/10 border-brand-500/20 text-brand-400'
          }`}>
            {demoMode ? <FlaskConical className="w-4 h-4" /> : <Radio className="w-4 h-4" />}
            {demoMode ? 'Demo Mode' : 'Live Arena'}
          </div>
          <h1 className="text-4xl font-black text-white">BYS Draw Arena</h1>
          <p className="text-dark-100 max-w-xl mx-auto">
            {demoMode
              ? 'Staff training mode — see exactly how a live draw works, step by step.'
              : 'Watch live draws, verify results, and track your winning tickets — all in one place.'}
          </p>
          {!demoMode && (
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Link href="/arena/calendar" className="inline-flex items-center gap-2 text-sm text-brand-400 hover:text-brand-300 transition-colors">
                <Calendar className="w-4 h-4" /> View full event calendar <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>

        {/* Demo or Live content */}
        {demoMode ? (
          <DemoArena />
        ) : loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
        ) : (
          <>
            {live.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-red-400 mb-4 flex items-center gap-2"><Radio className="w-4 h-4 animate-pulse" /> Live Now</h2>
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
              <div className="text-center py-20 text-dark-200">No draw events scheduled yet. Check back soon.</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
