'use client';
import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Pencil, Trash2, Loader2, Star, Eye, EyeOff } from 'lucide-react';
import { adminApi, type SiteEvent } from '@/lib/auth/admin-api';
import Modal from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';

const STATUS_STYLE: Record<string, string> = {
  DRAFT:     'bg-slate-100 text-slate-600 ring-slate-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELLED: 'bg-red-50 text-red-600 ring-red-200',
};

const CATEGORIES = ['SHOWCASE', 'DRAW', 'VIP', 'COMMUNITY', 'OTHER'];

const EMPTY: Partial<SiteEvent> = {
  title: '', description: '', category: 'OTHER', status: 'DRAFT',
  isFeatured: false, imageUrl: '', location: '', address: '',
  date: '', time: '', registrationUrl: '',
};

export default function AdminEventsPage() {
  const [events, setEvents]   = useState<SiteEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [modal, setModal]     = useState<{ open: boolean; editing: SiteEvent | null }>({ open: false, editing: null });
  const [form, setForm]       = useState<Partial<SiteEvent>>(EMPTY);

  async function load() {
    setLoading(true);
    try { setEvents(await adminApi.listAdminEvents()); }
    catch { setError('Failed to load events'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY); setModal({ open: true, editing: null }); }
  function openEdit(ev: SiteEvent) {
    setForm({
      ...ev,
      date: ev.date ? new Date(ev.date).toISOString().slice(0, 16) : '',
    });
    setModal({ open: true, editing: ev });
  }
  function closeModal() { setModal({ open: false, editing: null }); setError(''); }

  function field(key: keyof SiteEvent) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const payload = { ...form, date: form.date ? new Date(form.date).toISOString() : '' };
      if (modal.editing) await adminApi.updateEvent(modal.editing.id, payload);
      else await adminApi.createEvent(payload);
      closeModal(); await load();
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Failed to save'); }
    finally { setSaving(false); }
  }

  async function handleDelete(ev: SiteEvent) {
    if (!confirm(`Delete "${ev.title}"?`)) return;
    try { await adminApi.deleteEvent(ev.id); await load(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Failed'); }
  }

  async function toggleStatus(ev: SiteEvent) {
    const next = ev.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try { await adminApi.updateEvent(ev.id, { status: next }); await load(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Failed'); }
  }

  async function toggleFeatured(ev: SiteEvent) {
    try { await adminApi.updateEvent(ev.id, { isFeatured: !ev.isFeatured }); await load(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Failed'); }
  }

  const inputCls = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Events</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage public-facing events shown on the site</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" /> New Event
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No events yet. Create one to display it on the site.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Event</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Featured</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{ev.title}</p>
                    <p className="text-slate-400 text-xs truncate max-w-[220px]">{ev.location}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-500 text-xs">{formatDate(ev.date)}</td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                      {ev.category}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => toggleStatus(ev)} title="Click to toggle">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 cursor-pointer ${STATUS_STYLE[ev.status] ?? STATUS_STYLE.DRAFT}`}>
                        {ev.status}
                      </span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => toggleFeatured(ev)} title="Toggle featured" className={`p-1.5 rounded-lg transition-colors ${ev.isFeatured ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-amber-400'}`}>
                      <Star className="w-4 h-4" fill={ev.isFeatured ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3 justify-end">
                      <button onClick={() => toggleStatus(ev)} title={ev.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'} className="text-slate-400 hover:text-emerald-600 transition-colors">
                        {ev.status === 'PUBLISHED' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button onClick={() => openEdit(ev)} className="text-slate-400 hover:text-indigo-600 transition-colors"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(ev)} className="text-slate-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Event' : 'New Event'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Title <span className="text-red-500">*</span></label>
              <input required value={form.title ?? ''} onChange={field('title')} placeholder="MyLuckyWheels Grand Draw Night" className={inputCls} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Description <span className="text-red-500">*</span></label>
              <textarea required rows={3} value={form.description ?? ''} onChange={field('description')} placeholder="Event details..." className={`${inputCls} resize-none`} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select value={form.category ?? 'OTHER'} onChange={field('category')} className={inputCls}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select value={form.status ?? 'DRAFT'} onChange={field('status')} className={inputCls}>
                <option value="DRAFT">Draft — hidden from public</option>
                <option value="PUBLISHED">Published — visible on site</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date & Time <span className="text-red-500">*</span></label>
              <input required type="datetime-local" value={form.date ?? ''} onChange={field('date')} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Time Label</label>
              <input value={form.time ?? ''} onChange={field('time')} placeholder="e.g. 7:00 PM PHT" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location <span className="text-red-500">*</span></label>
              <input required value={form.location ?? ''} onChange={field('location')} placeholder="MyLuckyWheels HQ — Live Stream" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input value={form.address ?? ''} onChange={field('address')} placeholder="Full address or Online" className={inputCls} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Image URL</label>
              <input value={form.imageUrl ?? ''} onChange={field('imageUrl')} placeholder="https://..." className={inputCls} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Registration URL</label>
              <input value={form.registrationUrl ?? ''} onChange={field('registrationUrl')} placeholder="https://... or /raffles/..." className={inputCls} />
            </div>
            <div className="col-span-2 flex items-center gap-3">
              <input
                type="checkbox" id="featured" checked={form.isFeatured ?? false}
                onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="featured" className="text-sm text-slate-700 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500" /> Feature this event (shown prominently)
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
