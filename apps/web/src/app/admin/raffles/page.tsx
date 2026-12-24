'use client';
import { useEffect, useState, useRef } from 'react';
import { Tag, Plus, Pencil, Trash2, Loader2, GripVertical, X, Trophy, Upload, ImageIcon } from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';
import Modal from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import Image from 'next/image';

interface Mechanic { step: string; title: string; description: string; }
interface Prize { tier: string; label: string; description: string; imageUrl: string; }

const TIER_META: Record<string, { label: string; color: string }> = {
  grand:       { label: 'Grand Prize', color: 'text-yellow-500' },
  '1st':       { label: '1st Prize',   color: 'text-slate-400' },
  '2nd':       { label: '2nd Prize',   color: 'text-amber-600' },
  '3rd':       { label: '3rd Prize',   color: 'text-slate-500' },
  consolation: { label: 'Consolation', color: 'text-slate-400' },
};

const DEFAULT_PRIZES: Prize[] = [
  { tier: 'grand', label: '', description: '', imageUrl: '' },
  { tier: '1st',   label: '', description: '', imageUrl: '' },
  { tier: '2nd',   label: '', description: '', imageUrl: '' },
];

function ImageUploadButton({ value, onChange, folder, label }: {
  value: string; onChange: (url: string) => void; folder: string; label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setErr('');
    try {
      const [url] = await adminApi.uploadFiles(folder, [file]);
      onChange(url);
    } catch (ex: unknown) {
      setErr(ex instanceof Error ? ex.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (ref.current) ref.current.value = '';
    }
  }

  return (
    <div className="space-y-1.5">
      {label && <p className="text-xs font-medium text-slate-600">{label}</p>}
      <div className="flex gap-2 items-start">
        <div className="w-16 h-16 rounded-lg border border-slate-200 bg-slate-50 flex-shrink-0 overflow-hidden flex items-center justify-center">
          {value
            ? <Image src={value} alt="preview" width={64} height={64} className="object-cover w-full h-full" unoptimized />
            : <ImageIcon className="w-6 h-6 text-slate-300" />}
        </div>
        <div className="flex-1 space-y-1">
          <input ref={ref} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <button type="button" onClick={() => ref.current?.click()} disabled={uploading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-dashed border-indigo-400/60 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 transition-colors disabled:opacity-50 w-full justify-center">
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? 'Uploading…' : value ? 'Replace Image' : 'Upload Image'}
          </button>
          {value && <button type="button" onClick={() => onChange('')} className="text-xs text-red-400 hover:text-red-600 w-full text-center">Remove</button>}
          {err && <p className="text-xs text-red-500">{err}</p>}
        </div>
      </div>
    </div>
  );
}

interface Raffle {
  id: string; title: string; description: string; prizeDescription: string;
  ticketPrice: number; maxTickets: number; soldTickets: number;
  drawDate: string; status: string; createdAt: string; imageUrl?: string;
  mechanics?: Mechanic[];
  prizes?: Prize[];
  countdownThreshold?: number;
}

const STATUS_STYLE: Record<string, string> = {
  DRAFT:     'bg-slate-100 text-slate-600 ring-slate-200',
  ACTIVE:    'bg-emerald-50 text-emerald-700 ring-emerald-200',
  COMPLETED: 'bg-blue-50 text-blue-700 ring-blue-200',
  CANCELLED: 'bg-red-50 text-red-600 ring-red-200',
};

const DEFAULT_MECHANICS: Mechanic[] = [
  { step: '01', title: 'Purchase a Slot', description: 'Choose your lucky slot number and complete payment via GCash, Maya, or card.' },
  { step: '02', title: 'Ticket Confirmed', description: 'Your slot is locked in. You receive a confirmation with your unique ticket number.' },
  { step: '03', title: 'Pre-Draw Snapshot', description: 'Before the draw, a SHA-256 hash of the full ticket pool is published publicly.' },
  { step: '04', title: 'Live Draw', description: 'The draw is conducted live on Facebook & YouTube with an independent witness present.' },
  { step: '05', title: 'Winner Announced', description: 'One ticket is selected at random. The winner is contacted by the admin within 24 hours.' },
];

const EMPTY_FORM = {
  title: '', description: '', prizeDescription: '', imageUrl: '',
  ticketPrice: 100, maxTickets: 100, drawDate: '', status: 'ACTIVE',
  countdownThreshold: 50,
};

type Tab = 'details' | 'prizes' | 'mechanics';

export default function AdminRafflesPage() {
  const [raffles, setRaffles]     = useState<Raffle[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [saving, setSaving]       = useState(false);
  const [modal, setModal]         = useState<{ open: boolean; editing: Raffle | null }>({ open: false, editing: null });
  const [form, setForm]           = useState(EMPTY_FORM);
  const [mechanics, setMechanics] = useState<Mechanic[]>(DEFAULT_MECHANICS);
  const [prizes, setPrizes]       = useState<Prize[]>(DEFAULT_PRIZES);
  const [tab, setTab]             = useState<Tab>('details');

  async function load() {
    setLoading(true);
    try { setRaffles(await adminApi.listRaffles()); }
    catch { setError('Failed to load raffles'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setForm(EMPTY_FORM);
    setMechanics(DEFAULT_MECHANICS);
    setPrizes(DEFAULT_PRIZES);
    setTab('details');
    setModal({ open: true, editing: null });
  }

  function openEdit(r: Raffle) {
    setForm({
      title: r.title, description: r.description, prizeDescription: r.prizeDescription,
      imageUrl: r.imageUrl ?? '',
      ticketPrice: Number(r.ticketPrice), maxTickets: Number(r.maxTickets),
      drawDate: r.drawDate ? r.drawDate.slice(0, 16) : '',
      status: r.status,
      countdownThreshold: r.countdownThreshold ?? 50,
    });
    setMechanics(r.mechanics?.length ? r.mechanics : DEFAULT_MECHANICS);
    setPrizes(r.prizes?.length ? r.prizes : DEFAULT_PRIZES);
    setTab('details');
    setModal({ open: true, editing: r });
  }

  function closeModal() { setModal({ open: false, editing: null }); setError(''); }

  function field(key: keyof typeof EMPTY_FORM) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const val = (key === 'ticketPrice' || key === 'maxTickets' || key === 'countdownThreshold')
        ? Number(e.target.value) : e.target.value;
      setForm((f) => ({ ...f, [key]: val }));
    };
  }

  function updateMechanic(i: number, key: keyof Mechanic, value: string) {
    setMechanics((m) => m.map((item, idx) => idx === i ? { ...item, [key]: value } : item));
  }
  function addMechanic() {
    setMechanics((m) => [...m, { step: String(m.length + 1).padStart(2, '0'), title: '', description: '' }]);
  }
  function removeMechanic(i: number) {
    setMechanics((m) => m.filter((_, idx) => idx !== i).map((item, idx) => ({ ...item, step: String(idx + 1).padStart(2, '0') })));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        ticketPrice: Number(form.ticketPrice),
        maxTickets: Number(form.maxTickets),
        countdownThreshold: Number(form.countdownThreshold),
        drawDate: new Date(form.drawDate).toISOString(),
        mechanics,
        prizes: prizes.filter((p) => p.label.trim()),
      };
      if (modal.editing) await adminApi.updateRaffle(modal.editing.id, payload);
      else await adminApi.createRaffle(payload);
      closeModal();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  async function handleToggleStatus(r: Raffle) {
    const next = r.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    if (!confirm(`${next === 'ACTIVE' ? 'Publish' : 'Unpublish'} "${r.title}"?\n\n${
      next === 'ACTIVE' ? 'It will appear on the website and app.' : 'It will be hidden from the website and app.'
    }`)) return;
    try { await adminApi.updateRaffle(r.id, { status: next }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function handleDelete(r: Raffle) {
    if (!confirm(`Delete raffle "${r.title}"?`)) return;
    try { await adminApi.deleteRaffle(r.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  const inputCls = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Raffles</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage raffle campaigns, slots, pricing &amp; draw mechanics</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" /> New Raffle
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : raffles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Tag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No raffles yet</p>
        </div>
      ) : (
        <>
          <div className="space-y-2 lg:hidden">
            {raffles.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl px-4 py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">{r.title}</p>
                    <p className="text-slate-400 text-xs truncate">{r.prizeDescription}</p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 flex-shrink-0 ${STATUS_STYLE[r.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{r.status}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">{r.soldTickets}/{r.maxTickets} slots · ₱{Number(r.ticketPrice).toLocaleString('en-PH')}</p>
                    <div className="w-32 h-1.5 bg-slate-100 rounded-full mt-1">
                      <div className="h-1.5 bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, (r.soldTickets / r.maxTickets) * 100)}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleStatus(r)}
                      disabled={r.status === 'COMPLETED' || r.status === 'CANCELLED'}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors touch-manipulation disabled:opacity-40 ${
                        r.status === 'ACTIVE'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200 active:bg-amber-100'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200 active:bg-emerald-100'
                      }`}>
                      {r.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button onClick={() => openEdit(r)} className="p-2 rounded-xl text-slate-400 active:text-indigo-600 active:bg-indigo-50 transition-colors touch-manipulation"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(r)} className="p-2 rounded-xl text-slate-400 active:text-red-600 active:bg-red-50 transition-colors touch-manipulation"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Raffle</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Slots</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Price</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Draw Date</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {raffles.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{r.title}</p>
                      <p className="text-slate-400 text-xs truncate max-w-[200px]">{r.prizeDescription}</p>
                      {r.mechanics?.length
                        ? <p className="text-indigo-400 text-xs mt-0.5">{r.mechanics.length} mechanic steps</p>
                        : <p className="text-amber-400 text-xs mt-0.5">No mechanics set</p>}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{r.soldTickets} / {r.maxTickets}</p>
                      <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1">
                        <div className="h-1.5 bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, (r.soldTickets / r.maxTickets) * 100)}%` }} />
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">₱{Number(r.ticketPrice).toLocaleString('en-PH')}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{formatDate(r.drawDate)}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_STYLE[r.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{r.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3 justify-end">
                        <button
                          onClick={() => handleToggleStatus(r)}
                          disabled={r.status === 'COMPLETED' || r.status === 'CANCELLED'}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors disabled:opacity-40 ${
                            r.status === 'ACTIVE'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          }`}>
                          {r.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button onClick={() => openEdit(r)} className="text-slate-400 hover:text-indigo-600 transition-colors"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(r)} className="text-slate-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Raffle' : 'New Raffle'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>}

          <div className="flex border-b border-slate-200 -mt-1">
            {(['details', 'prizes', 'mechanics'] as Tab[]).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize ${tab === t ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
                {t === 'mechanics' ? `Draw Mechanics (${mechanics.length})` :
                 t === 'prizes'    ? `Prizes (${prizes.filter(p => p.label).length})` : 'Details'}
              </button>
            ))}
          </div>

          {tab === 'details' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Title <span className="text-red-500">*</span></label>
                <input required value={form.title} onChange={field('title')} placeholder="Grand Prize Raffle" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Prize Description <span className="text-red-500">*</span></label>
                <input required value={form.prizeDescription} onChange={field('prizeDescription')} placeholder="2024 Toyota Fortuner" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description} onChange={field('description')} rows={2} placeholder="Raffle details..." className={`${inputCls} resize-none`} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ticket Price (₱) <span className="text-red-500">*</span></label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">₱</span>
                  <input required type="number" min={1} value={form.ticketPrice} onChange={field('ticketPrice')} className={`${inputCls} pl-7`} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Total Slots <span className="text-red-500">*</span></label>
                <input required type="number" min={1} value={form.maxTickets} onChange={field('maxTickets')} placeholder="100" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Draw Date &amp; Time <span className="text-red-500">*</span></label>
                <input required type="datetime-local" value={form.drawDate} onChange={field('drawDate')} className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select value={form.status} onChange={field('status')} className={inputCls}>
                  <option value="ACTIVE">Active — visible &amp; open for ticket purchases</option>
                  <option value="DRAFT">Draft — hidden from public</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Countdown Timer Threshold
                  <span className="ml-1.5 text-slate-400 font-normal">(% sold before countdown shows)</span>
                </label>
                <div className="flex items-center gap-3">
                  <input type="number" min={0} max={100}
                    value={form.countdownThreshold}
                    onChange={field('countdownThreshold')}
                    className={`${inputCls} w-24`} />
                  <span className="text-xs text-slate-500">%</span>
                  <span className="text-xs text-slate-400">
                    {form.countdownThreshold === 0 ? 'Always visible' : `Hidden until ${form.countdownThreshold}% of slots are sold`}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">Set to 0 to always show. Default is 50%.</p>
              </div>
              <div className="col-span-2">
                <ImageUploadButton label="Raffle Cover Image" folder="raffles"
                  value={form.imageUrl} onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
              </div>
            </div>
          )}

          {tab === 'prizes' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">All fields are optional. Only prizes with a label will be saved and shown publicly.</p>
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {prizes.map((p, i) => {
                  const meta = TIER_META[p.tier];
                  return (
                    <div key={i} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Trophy className={`w-4 h-4 ${meta?.color ?? 'text-slate-400'}`} />
                          <select value={p.tier}
                            onChange={(e) => setPrizes((ps) => ps.map((x, idx) => idx === i ? { ...x, tier: e.target.value } : x))}
                            className="text-xs font-semibold bg-transparent border-none focus:outline-none text-slate-700 cursor-pointer">
                            {Object.entries(TIER_META).map(([val, m]) => <option key={val} value={val}>{m.label}</option>)}
                          </select>
                        </div>
                        <button type="button" onClick={() => setPrizes((ps) => ps.filter((_, idx) => idx !== i))} className="text-slate-300 hover:text-red-500 transition-colors">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <input value={p.label}
                        onChange={(e) => setPrizes((ps) => ps.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x))}
                        placeholder="Prize label, e.g. 2024 Toyota Fortuner"
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                      <input value={p.description}
                        onChange={(e) => setPrizes((ps) => ps.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))}
                        placeholder="Short description (optional)"
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                      <ImageUploadButton folder="prizes" value={p.imageUrl}
                        onChange={(url) => setPrizes((ps) => ps.map((x, idx) => idx === i ? { ...x, imageUrl: url } : x))} />
                    </div>
                  );
                })}
              </div>
              <button type="button" onClick={() => setPrizes((ps) => [...ps, { tier: 'consolation', label: '', description: '', imageUrl: '' }])}
                className="flex items-center gap-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
                <Plus className="w-3.5 h-3.5" /> Add Prize
              </button>
            </div>
          )}

          {tab === 'mechanics' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Define the step-by-step draw mechanics shown to participants on the raffle page.</p>
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {mechanics.map((m, i) => (
                  <div key={i} className="flex gap-2 items-start bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <GripVertical className="w-4 h-4 text-slate-300 mt-2 flex-shrink-0" />
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{m.step}</div>
                    <div className="flex-1 space-y-1.5">
                      <input value={m.title} onChange={(e) => updateMechanic(i, 'title', e.target.value)} placeholder="Step title"
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                      <textarea value={m.description} onChange={(e) => updateMechanic(i, 'description', e.target.value)} placeholder="Step description" rows={2}
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none" />
                    </div>
                    <button type="button" onClick={() => removeMechanic(i)} className="text-slate-300 hover:text-red-500 transition-colors mt-1 flex-shrink-0"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={addMechanic} className="flex items-center gap-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
                <Plus className="w-3.5 h-3.5" /> Add Step
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Create Raffle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
