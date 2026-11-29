'use client';
import { useEffect, useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Loader2, RotateCcw } from 'lucide-react';
import { adminApi, type AdminCampaign } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';

const STATUS_STYLE: Record<string, string> = {
  DRAFT:  'bg-slate-100 text-slate-600 ring-slate-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ENDED:  'bg-amber-50 text-amber-700 ring-amber-200',
};

const EMPTY = { title: '', subtitle: '', description: '', imageUrl: '', ctaLabel: 'Learn More', ctaHref: '/' };

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [saving, setSaving]       = useState(false);
  const [modal, setModal]         = useState<{ open: boolean; editing: AdminCampaign | null }>({ open: false, editing: null });
  const [form, setForm]           = useState(EMPTY);

  async function load() {
    setLoading(true);
    try { setCampaigns(await adminApi.listCampaigns()); }
    catch { setError('Failed to load campaigns'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY); setModal({ open: true, editing: null }); }
  function openEdit(c: AdminCampaign) {
    setForm({ title: c.title, subtitle: c.subtitle, description: c.description, imageUrl: c.imageUrl, ctaLabel: c.ctaLabel, ctaHref: c.ctaHref });
    setModal({ open: true, editing: c });
  }
  function closeModal() { setModal({ open: false, editing: null }); setError(''); }

  function field(key: keyof typeof EMPTY) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.editing) await adminApi.updateCampaign(modal.editing.id, form);
      else await adminApi.createCampaign(form);
      closeModal();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: AdminCampaign) {
    if (!confirm(`Delete campaign "${c.title}"?`)) return;
    try { await adminApi.deleteCampaign(c.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function handleStatusCycle(c: AdminCampaign) {
    const next = c.status === 'DRAFT' ? 'ACTIVE' : c.status === 'ACTIVE' ? 'ENDED' : 'DRAFT';
    try { await adminApi.updateCampaign(c.id, { status: next }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campaigns</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage promotional campaigns</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : campaigns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No campaigns yet</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-50">
          {campaigns.map((c) => (
            <div key={c.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_STYLE[c.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                    {c.status}
                  </span>
                  {c.badge && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-50 text-orange-700 ring-1 ring-orange-200">
                      {c.badge}
                    </span>
                  )}
                </div>
                <p className="font-semibold text-slate-900">{c.title}</p>
                <p className="text-slate-400 text-xs">{c.subtitle}</p>
                {c.endsAt && <p className="text-slate-400 text-xs mt-0.5">Ends: {formatDate(c.endsAt)}</p>}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <button onClick={() => handleStatusCycle(c)} className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                  <RotateCcw className="w-3.5 h-3.5" /> Cycle
                </button>
                <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(c)} className="text-slate-400 hover:text-red-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Campaign' : 'New Campaign'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Title <span className="text-red-500">*</span></label>
              <input
                required value={form.title} onChange={field('title')}
                placeholder="Summer Giveaway"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Subtitle</label>
              <input
                value={form.subtitle} onChange={field('subtitle')}
                placeholder="Win big this summer"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                value={form.description} onChange={field('description')} rows={3}
                placeholder="Campaign details..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Image URL</label>
              <input
                value={form.imageUrl} onChange={field('imageUrl')}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CTA Label</label>
              <input
                value={form.ctaLabel} onChange={field('ctaLabel')}
                placeholder="Learn More"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CTA URL</label>
              <input
                value={form.ctaHref} onChange={field('ctaHref')}
                placeholder="/raffles"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
