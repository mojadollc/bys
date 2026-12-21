'use client';
import { useEffect, useState } from 'react';
import { Trophy, Plus, Pencil, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { adminApi, type WinnerStory } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import ImageUpload from '@/components/ui/ImageUpload';

const EMPTY = {
  winnerName: '', carName: '', imageUrl: '', quote: '',
  raffleTitle: '', drawnAt: '', isPublished: false, sortOrder: 0,
};

export default function AdminWinnerStoriesPage() {
  const [stories, setStories]   = useState<WinnerStory[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);
  const [modal, setModal]       = useState<{ open: boolean; editing: WinnerStory | null }>({ open: false, editing: null });
  const [form, setForm]         = useState(EMPTY);

  async function load() {
    setLoading(true);
    try { setStories(await adminApi.listWinnerStories()); }
    catch { setError('Failed to load winner stories'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY); setModal({ open: true, editing: null }); }
  function openEdit(s: WinnerStory) {
    setForm({
      winnerName: s.winnerName, carName: s.carName, imageUrl: s.imageUrl,
      quote: s.quote, raffleTitle: s.raffleTitle,
      drawnAt: s.drawnAt.slice(0, 10), isPublished: s.isPublished, sortOrder: s.sortOrder,
    });
    setModal({ open: true, editing: s });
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
      if (modal.editing) await adminApi.updateWinnerStory(modal.editing.id, form);
      else await adminApi.createWinnerStory(form);
      closeModal();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  async function handleDelete(s: WinnerStory) {
    if (!confirm(`Delete story for "${s.winnerName}"?`)) return;
    try { await adminApi.deleteWinnerStory(s.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function togglePublish(s: WinnerStory) {
    try { await adminApi.updateWinnerStory(s.id, { isPublished: !s.isPublished }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Winner Stories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage real winner stories shown on the Trust page</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> New Story
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : stories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No winner stories yet</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-50">
          {stories.map((s) => (
            <div key={s.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
              {s.imageUrl && (
                <img src={s.imageUrl} alt={s.winnerName} className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${s.isPublished ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-200'}`}>
                    {s.isPublished ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-xs text-slate-400">Order: {s.sortOrder}</span>
                </div>
                <p className="font-semibold text-slate-900">{s.winnerName} — {s.carName}</p>
                <p className="text-slate-400 text-xs truncate">{s.raffleTitle} · {formatDate(s.drawnAt)}</p>
                <p className="text-slate-500 text-xs mt-0.5 truncate italic">"{s.quote}"</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <button onClick={() => togglePublish(s)} className="text-slate-400 hover:text-indigo-600 transition-colors" title={s.isPublished ? 'Unpublish' : 'Publish'}>
                  {s.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => openEdit(s)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(s)} className="text-slate-400 hover:text-red-600 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Winner Story' : 'New Winner Story'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Winner Name <span className="text-red-500">*</span></label>
              <input required value={form.winnerName} onChange={field('winnerName')} placeholder="Juan dela Cruz"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Car Won <span className="text-red-500">*</span></label>
              <input required value={form.carName} onChange={field('carName')} placeholder="2024 Toyota GR86"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Raffle Title <span className="text-red-500">*</span></label>
              <input required value={form.raffleTitle} onChange={field('raffleTitle')} placeholder="MyLuckyWheels Raffle #12"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Draw Date <span className="text-red-500">*</span></label>
              <input required type="date" value={form.drawnAt} onChange={field('drawnAt')}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Winner Quote <span className="text-red-500">*</span></label>
              <textarea required value={form.quote} onChange={field('quote')} rows={2}
                placeholder="I never thought I'd win! MyLuckyWheels made my dream come true."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none" />
            </div>
            <div className="sm:col-span-2">
              <ImageUpload folder="winner-stories"
                values={form.imageUrl ? [form.imageUrl] : []}
                onChange={(urls) => setForm((f) => ({ ...f, imageUrl: urls[0] ?? '' }))}
                label="Winner Photo"
                max={1} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sort Order</label>
              <input type="number" value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: +e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div className="flex items-center gap-3 pt-5">
              <input type="checkbox" id="isPublished" checked={form.isPublished}
                onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              <label htmlFor="isPublished" className="text-sm font-medium text-slate-700">Publish immediately</label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Create Story'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
