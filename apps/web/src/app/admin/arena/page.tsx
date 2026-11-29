'use client';
import { useEffect, useState } from 'react';
import {
  Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, ChevronDown, ChevronUp,
} from 'lucide-react';
import { adminApi, type AdminDrawEvent, type AdminDrawSnapshot, type AdminWitness, type AdminWinnerClaim } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

type Section = 'events' | 'claims';

function GateStatus({ event }: { event: AdminDrawEvent }) {
  const hasMechanic  = !!event.mechanic;
  const hasWitness   = (event.witnesses ?? []).some((w) => w.status === 'APPROVED');
  const hasSnapshot  = (event._count?.snapshots ?? 0) > 0;
  const allGreen     = hasMechanic && hasWitness && hasSnapshot;

  return (
    <div className={`rounded-xl p-3 border text-xs space-y-1.5 ${allGreen ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
      <p className={`font-semibold ${allGreen ? 'text-emerald-400' : 'text-amber-400'}`}>
        {allGreen ? '✅ All gates passed — draw can be executed' : '⚠️ Gates incomplete — draw blocked'}
      </p>
      {[
        { label: 'Legal authorization recorded', ok: hasMechanic },
        { label: 'At least one approved witness', ok: hasWitness },
        { label: 'Ticket pool snapshot taken',    ok: hasSnapshot },
      ].map(({ label, ok }) => (
        <div key={label} className={`flex items-center gap-2 ${ok ? 'text-emerald-400' : 'text-dark-200'}`}>
          {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
          {label}
        </div>
      ))}
    </div>
  );
}

function EventPanel({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  // Witness form
  const [wName, setWName] = useState('');
  const [wRole, setWRole] = useState('');

  // Mechanic form
  const [authRef, setAuthRef] = useState('');
  const [mechDesc, setMechDesc] = useState('');

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  return (
    <div className="card p-5 space-y-4">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-left">
        <div>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border mr-2 ${
            event.status === 'LIVE' ? 'text-red-400 border-red-500/30 bg-red-500/10' :
            event.status === 'COMPLETED' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
            'text-blue-400 border-blue-500/30 bg-blue-500/10'
          }`}>{event.status}</span>
          <span className="text-white font-bold">{event.title}</span>
          <span className="text-dark-200 text-xs ml-2">{formatDate(event.scheduledAt)}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-dark-400" /> : <ChevronDown className="w-4 h-4 text-dark-400" />}
      </button>

      {open && (
        <div className="space-y-5 pt-2 border-t border-dark-600">
          <GateStatus event={event} />

          {/* Snapshot */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <Camera className="w-4 h-4 text-brand-500" /> Ticket Pool Snapshot
            </h4>
            {(event.snapshots ?? []).length > 0 ? (
              <div className="space-y-1">
                {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                  <div key={s.id} className="text-xs text-dark-100 font-mono bg-dark-700 rounded-lg px-3 py-2">
                    <span className="text-emerald-400">{s.ticketCount} tickets</span> · {s.participantCount} participants · <span className="text-dark-300">{s.ticketPoolHash.slice(0, 16)}…</span> · {formatDate(s.createdAt)}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-dark-200 text-xs">No snapshot taken yet.</p>
            )}
            {event.status !== 'COMPLETED' && (
              <button
                onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))}
                disabled={!!busy}
                className="mt-2 btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                {busy === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                Take Snapshot
              </button>
            )}
          </div>

          {/* Witnesses */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-purple-400" /> Witnesses
            </h4>
            {(event.witnesses ?? []).length > 0 ? (
              <div className="space-y-1 mb-3">
                {(event.witnesses as AdminWitness[]).map((w) => (
                  <div key={w.id} className="flex items-center justify-between text-xs bg-dark-700 rounded-lg px-3 py-2">
                    <span className="text-white">{w.witnessName} <span className="text-dark-300">({w.witnessRole})</span></span>
                    <div className="flex items-center gap-2">
                      <span className={w.status === 'APPROVED' ? 'text-emerald-400' : 'text-amber-400'}>{w.status}</span>
                      {w.status === 'PENDING' && event.status !== 'COMPLETED' && (
                        <button
                          onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))}
                          disabled={!!busy}
                          className="text-emerald-400 hover:text-emerald-300 underline"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-dark-200 text-xs mb-3">No witnesses added yet.</p>
            )}
            {event.status !== 'COMPLETED' && (
              <div className="flex gap-2">
                <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Witness name"
                  className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-brand-500" />
                <input value={wRole} onChange={(e) => setWRole(e.target.value)} placeholder="Role"
                  className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-brand-500" />
                <button
                  onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                  disabled={!!busy || !wName || !wRole}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  {busy === 'witness' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add'}
                </button>
              </div>
            )}
          </div>

          {/* Mechanic */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Legal Authorization
            </h4>
            {event.mechanic ? (
              <div className="text-xs bg-dark-700 rounded-lg px-3 py-2 space-y-1">
                <p className="text-emerald-400 font-semibold">✅ Recorded</p>
                <p className="text-dark-100">Ref: <span className="text-white">{event.mechanic.legalAuthRef}</span></p>
                <p className="text-dark-100">Method: <span className="text-white">{event.mechanic.mechanicDesc}</span></p>
                <p className="text-dark-300">{formatDate(event.mechanic.approvedAt)}</p>
              </div>
            ) : event.status !== 'COMPLETED' ? (
              <div className="space-y-2">
                <input value={authRef} onChange={(e) => setAuthRef(e.target.value)} placeholder="Legal auth reference (e.g. AUTH-2025-001)"
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-brand-500" />
                <input value={mechDesc} onChange={(e) => setMechDesc(e.target.value)} placeholder="Draw mechanic description"
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-brand-500" />
                <button
                  onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                  disabled={!!busy || !authRef || !mechDesc}
                  className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  {busy === 'mechanic' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Record Authorization
                </button>
              </div>
            ) : (
              <p className="text-dark-200 text-xs">No authorization recorded.</p>
            )}
          </div>

          {/* Execute / Publish / Verify */}
          {event.status !== 'COMPLETED' && event.status !== 'CANCELLED' && (
            <div className="pt-2 border-t border-dark-600">
              <button
                onClick={() => {
                  if (!confirm('Execute the draw now? This action is irreversible.')) return;
                  act('execute', () => adminApi.executeDraw(event.id));
                }}
                disabled={!!busy}
                className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {busy === 'execute' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Execute Draw
              </button>
              <p className="text-dark-300 text-xs text-center mt-1">Requires all three gates to be satisfied.</p>
            </div>
          )}

          {err && <p className="text-red-400 text-xs">{err}</p>}
        </div>
      )}
    </div>
  );
}

function ClaimsPanel() {
  const [claims, setClaims] = useState<AdminWinnerClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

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

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>;

  return (
    <div className="space-y-3">
      {claims.length === 0 && <p className="text-dark-200 text-sm text-center py-10">No claims submitted yet.</p>}
      {claims.map((c) => (
        <div key={c.id} className="card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-white font-semibold">{c.fullName}</p>
            <span className={`text-xs font-semibold ${c.status === 'APPROVED' ? 'text-emerald-400' : c.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'}`}>
              {c.status}
            </span>
          </div>
          <p className="text-dark-200 text-xs">{c.draw?.raffle?.title} · {c.contactEmail} · {c.contactPhone}</p>
          <p className="text-dark-300 text-xs font-mono">ID: {c.idDocRef}</p>
          {c.status === 'PENDING' && (
            <div className="flex gap-2 pt-1">
              <button onClick={() => review(c.id, 'APPROVED', 'ID verified')} disabled={!!busy}
                className="flex-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs py-1.5 rounded-lg hover:bg-emerald-500/20 transition-colors">
                {busy === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Approve'}
              </button>
              <button onClick={() => review(c.id, 'REJECTED', 'ID mismatch')} disabled={!!busy}
                className="flex-1 bg-red-500/10 border border-red-500/30 text-red-400 text-xs py-1.5 rounded-lg hover:bg-red-500/20 transition-colors">
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function AdminArenaPage() {
  const [section, setSection] = useState<Section>('events');
  const [events, setEvents] = useState<AdminDrawEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Create event form
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' });

  function loadEvents() {
    setLoading(true);
    adminApi.listClaims; // keep import used
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/arena/events`)
      .then((r) => r.json())
      .then(setEvents)
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadEvents(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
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
      setCreateForm({ raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' });
      loadEvents();
    } finally { setCreating(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Radio className="w-6 h-6 text-brand-500" />
          <h1 className="text-2xl font-black text-white">Draw Arena</h1>
        </div>
        <div className="flex gap-2">
          {(['events', 'claims'] as Section[]).map((s) => (
            <button key={s} onClick={() => setSection(s)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${section === s ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-100 hover:text-white'}`}>
              {s === 'events' ? 'Draw Events' : 'Claims'}
            </button>
          ))}
        </div>
      </div>

      {section === 'events' && (
        <>
          <button onClick={() => setShowCreate((v) => !v)}
            className="btn-secondary text-sm flex items-center gap-2">
            <Globe className="w-4 h-4" /> {showCreate ? 'Cancel' : 'Create Draw Event'}
          </button>

          {showCreate && (
            <form onSubmit={handleCreate} className="card p-5 space-y-3">
              {[
                { name: 'raffleId',      label: 'Raffle ID',         placeholder: 'UUID of the raffle' },
                { name: 'title',         label: 'Event Title',       placeholder: 'BYS December Draw' },
                { name: 'description',   label: 'Description',       placeholder: 'Optional description' },
                { name: 'youtubeVideoId',label: 'YouTube Video ID',  placeholder: 'e.g. dQw4w9WgXcQ (optional)' },
              ].map(({ name, label, placeholder }) => (
                <div key={name}>
                  <label className="block text-xs text-dark-200 mb-1">{label}</label>
                  <input required={name !== 'description' && name !== 'youtubeVideoId'}
                    value={createForm[name as keyof typeof createForm]}
                    onChange={(e) => setCreateForm((f) => ({ ...f, [name]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs text-dark-200 mb-1">Scheduled At</label>
                <input required type="datetime-local" value={createForm.scheduledAt}
                  onChange={(e) => setCreateForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500" />
              </div>
              <button type="submit" disabled={creating}
                className="btn-primary py-2 flex items-center justify-center gap-2 w-full">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                Create Event
              </button>
            </form>
          )}

          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>
          ) : events.length === 0 ? (
            <p className="text-dark-200 text-sm text-center py-10">No draw events yet.</p>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <EventPanel key={ev.id} event={ev} onRefresh={loadEvents} />
              ))}
            </div>
          )}
        </>
      )}

      {section === 'claims' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-brand-500" />
            <h2 className="text-lg font-bold text-white">Winner Claims</h2>
          </div>
          <ClaimsPanel />
        </div>
      )}
    </div>
  );
}
