'use client';
import { useEffect, useState } from 'react';
import {
  Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, ChevronDown, ChevronUp, Plus,
} from 'lucide-react';
import { adminApi, type AdminDrawEvent, type AdminDrawSnapshot, type AdminWitness, type AdminWinnerClaim } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

type Section = 'events' | 'claims';

const EVENT_STATUS_STYLE: Record<string, string> = {
  SCHEDULED: 'bg-blue-50 text-blue-700 ring-blue-200',
  LIVE:      'bg-red-50 text-red-700 ring-red-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
};

function GateStatus({ event }: { event: AdminDrawEvent }) {
  const hasMechanic = !!event.mechanic;
  const hasWitness  = (event.witnesses ?? []).some((w) => w.status === 'APPROVED');
  const hasSnapshot = (event._count?.snapshots ?? 0) > 0;
  const allGreen    = hasMechanic && hasWitness && hasSnapshot;

  return (
    <div className={`rounded-lg p-4 border text-xs space-y-2 ${allGreen ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
      <p className={`font-semibold text-sm ${allGreen ? 'text-emerald-700' : 'text-amber-700'}`}>
        {allGreen ? '✅ All gates passed — draw can be executed' : '⚠️ Gates incomplete — draw blocked'}
      </p>
      {[
        { label: 'Legal authorization recorded', ok: hasMechanic },
        { label: 'At least one approved witness', ok: hasWitness },
        { label: 'Ticket pool snapshot taken',    ok: hasSnapshot },
      ].map(({ label, ok }) => (
        <div key={label} className={`flex items-center gap-2 ${ok ? 'text-emerald-700' : 'text-amber-600'}`}>
          {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
          {label}
        </div>
      ))}
    </div>
  );
}

function EventPanel({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr]   = useState('');
  const [wName, setWName] = useState('');
  const [wRole, setWRole] = useState('');
  const [authRef, setAuthRef]   = useState('');
  const [mechDesc, setMechDesc] = useState('');

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  const inputCls = 'w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent';

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors text-left">
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${EVENT_STATUS_STYLE[event.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
            {event.status}
          </span>
          <span className="font-semibold text-slate-900">{event.title}</span>
          <span className="text-slate-400 text-xs">{formatDate(event.scheduledAt)}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-slate-100">
          <div className="pt-4"><GateStatus event={event} /></div>

          {/* Snapshot */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-600" /> Ticket Pool Snapshot
            </h4>
            {(event.snapshots ?? []).length > 0 ? (
              <div className="space-y-1.5">
                {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                  <div key={s.id} className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="text-emerald-700 font-semibold">{s.ticketCount} tickets</span>
                    <span className="text-slate-400"> · {s.participantCount} participants · {s.ticketPoolHash.slice(0, 16)}… · {formatDate(s.createdAt)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-xs">No snapshot taken yet.</p>
            )}
            {event.status !== 'COMPLETED' && (
              <button onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))} disabled={!!busy}
                className="mt-2 flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                {busy === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                Take Snapshot
              </button>
            )}
          </div>

          {/* Witnesses */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-violet-600" /> Witnesses
            </h4>
            {(event.witnesses ?? []).length > 0 && (
              <div className="space-y-1.5 mb-3">
                {(event.witnesses as AdminWitness[]).map((w) => (
                  <div key={w.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="text-slate-900 font-medium">{w.witnessName} <span className="text-slate-400 font-normal">({w.witnessRole})</span></span>
                    <div className="flex items-center gap-2">
                      <span className={w.status === 'APPROVED' ? 'text-emerald-600 font-semibold' : 'text-amber-600'}>{w.status}</span>
                      {w.status === 'PENDING' && event.status !== 'COMPLETED' && (
                        <button onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))} disabled={!!busy}
                          className="text-indigo-600 hover:text-indigo-800 font-medium underline disabled:opacity-40">
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {event.status !== 'COMPLETED' && (
              <div className="flex gap-2">
                <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Witness name" className={inputCls} />
                <input value={wRole} onChange={(e) => setWRole(e.target.value)} placeholder="Role" className={inputCls} />
                <button onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                  disabled={!!busy || !wName || !wRole}
                  className="flex-shrink-0 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-40">
                  {busy === 'witness' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add'}
                </button>
              </div>
            )}
          </div>

          {/* Mechanic */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Legal Authorization
            </h4>
            {event.mechanic ? (
              <div className="text-xs bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 space-y-1">
                <p className="text-emerald-700 font-semibold">✅ Recorded</p>
                <p className="text-slate-600">Ref: <span className="font-medium text-slate-900">{event.mechanic.legalAuthRef}</span></p>
                <p className="text-slate-600">Method: <span className="font-medium text-slate-900">{event.mechanic.mechanicDesc}</span></p>
                <p className="text-slate-400">{formatDate(event.mechanic.approvedAt)}</p>
              </div>
            ) : event.status !== 'COMPLETED' ? (
              <div className="space-y-2">
                <input value={authRef} onChange={(e) => setAuthRef(e.target.value)} placeholder="Legal auth reference (e.g. AUTH-2025-001)" className={inputCls} />
                <input value={mechDesc} onChange={(e) => setMechDesc(e.target.value)} placeholder="Draw mechanic description" className={inputCls} />
                <button onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                  disabled={!!busy || !authRef || !mechDesc}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                  {busy === 'mechanic' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Record Authorization
                </button>
              </div>
            ) : (
              <p className="text-slate-400 text-xs">No authorization recorded.</p>
            )}
          </div>

          {/* Execute */}
          {event.status !== 'COMPLETED' && event.status !== 'CANCELLED' && (
            <div className="pt-2 border-t border-slate-100">
              <button onClick={() => { if (!confirm('Execute the draw now? This action is irreversible.')) return; act('execute', () => adminApi.executeDraw(event.id)); }}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-40">
                {busy === 'execute' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Execute Draw
              </button>
              <p className="text-slate-400 text-xs text-center mt-1.5">Requires all three gates to be satisfied.</p>
            </div>
          )}

          {err && <p className="text-red-600 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</p>}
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

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-indigo-600 animate-spin" /></div>;

  return (
    <div className="space-y-3">
      {claims.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No claims submitted yet</p>
        </div>
      )}
      {claims.map((c) => (
        <div key={c.id} className="bg-white border border-slate-200 rounded-xl px-5 py-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-900">{c.fullName}</p>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ring-1 ${
              c.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' :
              c.status === 'REJECTED' ? 'bg-red-50 text-red-700 ring-red-200' :
              'bg-amber-50 text-amber-700 ring-amber-200'
            }`}>{c.status}</span>
          </div>
          <p className="text-slate-500 text-xs">{c.draw?.raffle?.title} · {c.contactEmail} · {c.contactPhone}</p>
          <p className="text-slate-400 text-xs font-mono">ID: {c.idDocRef}</p>
          {c.status === 'PENDING' && (
            <div className="flex gap-2 pt-1">
              <button onClick={() => review(c.id, 'APPROVED', 'ID verified')} disabled={!!busy}
                className="flex-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 py-2 rounded-lg transition-colors disabled:opacity-40">
                {busy === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Approve'}
              </button>
              <button onClick={() => review(c.id, 'REJECTED', 'ID mismatch')} disabled={!!busy}
                className="flex-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 py-2 rounded-lg transition-colors disabled:opacity-40">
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
  const [events, setEvents]   = useState<AdminDrawEvent[]>([]);
  const [raffles, setRaffles] = useState<{ id: string; title: string; status: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating]     = useState(false);
  const [createErr, setCreateErr]   = useState('');
  const [createForm, setCreateForm] = useState({ raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' });

  function loadEvents() {
    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/arena/events`)
      .then((r) => r.json()).then(setEvents).catch(() => {}).finally(() => setLoading(false));
  }

  useEffect(() => {
    loadEvents();
    adminApi.listRaffles().then(setRaffles).catch(() => {});
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault(); setCreating(true);
    try {
      await adminApi.createDrawEvent({
        raffleId: createForm.raffleId, title: createForm.title,
        description: createForm.description,
        scheduledAt: new Date(createForm.scheduledAt).toISOString(),
        youtubeVideoId: createForm.youtubeVideoId || undefined,
      });
      setShowCreate(false);
      setCreateForm({ raffleId: '', title: '', description: '', scheduledAt: '', youtubeVideoId: '' });
      loadEvents();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Failed to create event');
    } finally { setCreating(false); }
  }

  const inputCls = 'w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Radio className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Draw Arena</h1>
            <p className="text-sm text-slate-500">Manage live draw events and winner claims</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['events', 'claims'] as Section[]).map((s) => (
            <button key={s} onClick={() => setSection(s)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                section === s ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}>
              {s === 'events' ? 'Draw Events' : 'Claims'}
            </button>
          ))}
        </div>
      </div>

      {section === 'events' && (
        <>
          <button onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 px-4 py-2 rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> {showCreate ? 'Cancel' : 'Create Draw Event'}
          </button>

          {showCreate && (
            <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="font-semibold text-slate-900">New Draw Event</h3>
              {createErr && <p className="text-red-600 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">{createErr}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Raffle <span className="text-red-500">*</span></label>
                  <select required value={createForm.raffleId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, raffleId: e.target.value }))}
                    className={inputCls}>
                    <option value="">— Select a raffle —</option>
                    {raffles.map((r) => (
                      <option key={r.id} value={r.id}>{r.title} ({r.status})</option>
                    ))}
                  </select>
                </div>
                {[
                  { name: 'title',          label: 'Event Title',      placeholder: 'BYS December Draw',  required: true },
                  { name: 'description',    label: 'Description',      placeholder: 'Optional',           required: false },
                  { name: 'youtubeVideoId', label: 'YouTube Video ID', placeholder: 'e.g. dQw4w9WgXcQ',  required: false },
                ].map(({ name, label, placeholder, required }) => (
                  <div key={name}>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                    <input required={required} value={createForm[name as keyof typeof createForm]}
                      onChange={(e) => setCreateForm((f) => ({ ...f, [name]: e.target.value }))}
                      placeholder={placeholder} className={inputCls} />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Scheduled At <span className="text-red-500">*</span></label>
                  <input required type="datetime-local" value={createForm.scheduledAt}
                    onChange={(e) => setCreateForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                    className={inputCls} />
                </div>
              </div>
              <button type="submit" disabled={creating}
                className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg transition-colors disabled:opacity-40">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                Create Event
              </button>
            </form>
          )}

          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-indigo-600 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
              <Radio className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No draw events yet</p>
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
            <Trophy className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-semibold text-slate-900">Winner Claims</h2>
          </div>
          <ClaimsPanel />
        </div>
      )}
    </div>
  );
}
