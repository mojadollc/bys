'use client';
import { useEffect, useState } from 'react';
import {
  Radio, Camera, UserCheck, ShieldCheck, Play, Globe, CheckCircle2,
  Trophy, Loader2, AlertTriangle, ChevronDown, ChevronUp, Plus, X, Trash2, FlaskConical, ExternalLink,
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

function LiveDrawControls({ event, onRefresh }: { event: AdminDrawEvent; onRefresh: () => void }) {
  const [busy, setBusy] = useState('');
  const [err, setErr]   = useState('');

  // Parse prizes from raffle — AdminDrawEvent doesn't carry raffle.prizes,
  // so we derive prize count from liveDrawPicks if available, else default to 1.
  const prizes: Array<{ label: string }> = (event as unknown as { raffle?: { prizes?: Array<{ label: string }> } }).raffle?.prizes ?? [{ label: 'Grand Prize' }];

  async function act(label: string, fn: () => Promise<unknown>) {
    setBusy(label); setErr('');
    try { await fn(); onRefresh(); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(''); }
  }

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-white flex items-center gap-2">
        <Radio className="w-4 h-4 text-red-400 animate-pulse" /> Live Draw Controls
      </h4>
      {prizes.map((prize, idx) => (
        <div key={idx} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 gap-3">
          <span className="text-white text-sm font-medium">{prize.label}</span>
          <div className="flex gap-2">
            <button
              onClick={() => act(`pick-${idx}`, () => adminApi.pickPrize(event.id, idx))}
              disabled={!!busy}
              className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
            >
              {busy === `pick-${idx}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Pick'}
            </button>
            <button
              onClick={() => act(`reveal-${idx}`, () => adminApi.revealPrize(event.id, idx))}
              disabled={!!busy}
              className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
            >
              {busy === `reveal-${idx}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Reveal'}
            </button>
          </div>
        </div>
      ))}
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
          <div className="pt-4"><GateStatus event={event} /></div>

          {/* Live Draw Controls (only when LIVE) */}
          {event.status === 'LIVE' && (
            <LiveDrawControls event={event} onRefresh={onRefresh} />
          )}

          {/* Snapshot */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-400" /> Ticket Pool Snapshot
            </h4>
            {(event.snapshots ?? []).length > 0 ? (
              <div className="space-y-1.5">
                {(event.snapshots as AdminDrawSnapshot[]).map((s) => (
                  <div key={s.id} className="text-xs font-mono bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <span className="text-emerald-400 font-semibold">{s.ticketCount} tickets</span>
                    <span className="text-gray-500"> · {s.participantCount} participants · {s.ticketPoolHash.slice(0, 16)}… · {formatDate(s.createdAt)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-xs">No snapshot taken yet.</p>
            )}
            {event.status !== 'COMPLETED' && (
              <button
                onClick={() => act('snapshot', () => adminApi.takeSnapshot(event.id))}
                disabled={!!busy}
                className="mt-2 flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
              >
                {busy === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                Take Snapshot
              </button>
            )}
          </div>

          {/* Witnesses */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-violet-400" /> Witnesses
            </h4>
            {(event.witnesses ?? []).length > 0 && (
              <div className="space-y-1.5 mb-3">
                {(event.witnesses as AdminWitness[]).map((w) => (
                  <div key={w.id} className="flex items-center justify-between text-xs bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <span className="text-white font-medium">{w.witnessName} <span className="text-gray-400 font-normal">({w.witnessRole})</span></span>
                    <div className="flex items-center gap-2">
                      <span className={w.status === 'APPROVED' ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>{w.status}</span>
                      {w.status === 'PENDING' && event.status !== 'COMPLETED' && (
                        <button
                          onClick={() => act(`approve-${w.id}`, () => adminApi.approveWitness(w.id))}
                          disabled={!!busy}
                          className="text-indigo-400 hover:text-indigo-300 font-medium underline disabled:opacity-40"
                        >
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
                <button
                  onClick={() => act('witness', () => adminApi.addWitness(event.id, { witnessName: wName, witnessRole: wRole }).then(() => { setWName(''); setWRole(''); }))}
                  disabled={!!busy || !wName || !wRole}
                  className="flex-shrink-0 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-40"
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
              <div className="text-xs bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-3 space-y-1">
                <p className="text-emerald-400 font-semibold">✅ Recorded</p>
                <p className="text-gray-300">Ref: <span className="font-medium text-white">{event.mechanic.legalAuthRef}</span></p>
                <p className="text-gray-300">Method: <span className="font-medium text-white">{event.mechanic.mechanicDesc}</span></p>
                <p className="text-gray-500">{formatDate(event.mechanic.approvedAt)}</p>
              </div>
            ) : event.status !== 'COMPLETED' ? (
              <div className="space-y-2">
                <input value={authRef} onChange={(e) => setAuthRef(e.target.value)} placeholder="Legal auth reference (e.g. AUTH-2025-001)" className={inputCls} />
                <input value={mechDesc} onChange={(e) => setMechDesc(e.target.value)} placeholder="Draw mechanic description" className={inputCls} />
                <button
                  onClick={() => act('mechanic', () => adminApi.recordMechanic(event.id, { legalAuthRef: authRef, mechanicDesc: mechDesc }))}
                  disabled={!!busy || !authRef || !mechDesc}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
                >
                  {busy === 'mechanic' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Record Authorization
                </button>
              </div>
            ) : (
              <p className="text-gray-500 text-xs">No authorization recorded.</p>
            )}
          </div>

          {/* Execute */}
          {event.status !== 'COMPLETED' && event.status !== 'CANCELLED' && (
            <div className="pt-2 border-t border-gray-800 space-y-2">
              <button
                onClick={() => { if (!confirm('Execute the draw now? This action is irreversible.')) return; act('execute', () => adminApi.executeDraw(event.id)); }}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-40"
              >
                {busy === 'execute' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                Execute Draw
              </button>
              <button
                onClick={() => act('live', () => adminApi.startLiveDraw(event.id))}
                disabled={!!busy}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-40"
              >
                {busy === 'live' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                Start Live Draw
              </button>
              {event.status === 'LIVE' && (
                <Link
                  href={`/arena/live/${event.id}`}
                  target="_blank"
                  className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-4 h-4" /> Open Live Draw Screen
                </Link>
              )}
              <p className="text-gray-600 text-xs text-center">Requires all three gates to be satisfied.</p>
            </div>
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
