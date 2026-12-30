'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  Link2, Plus, Pencil, Trash2, Loader2, RefreshCw,
  Copy, Check, ToggleLeft, ToggleRight, X, Save, ExternalLink, MousePointerClick,
} from 'lucide-react';
import { adminApi, type ShortLink } from '@/lib/auth/admin-api';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') ?? 'https://myluckywheels.com';

function shortUrl(slug: string) {
  return `${BASE_URL}/s/${slug}`;
}

function Modal({
  initial, onClose, onSaved,
}: {
  initial?: ShortLink;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    slug:        initial?.slug        ?? '',
    destination: initial?.destination ?? '',
    title:       initial?.title       ?? '',
    isActive:    initial?.isActive    ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  function set<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    if (!form.slug)        { setError('Slug is required'); return; }
    if (!form.destination) { setError('Destination URL is required'); return; }
    if (!/^[a-z0-9-]+$/.test(form.slug)) { setError('Slug must be lowercase letters, numbers, and hyphens only'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await adminApi.updateShortLink(initial!.id, form);
      } else {
        await adminApi.createShortLink(form);
      }
      onSaved();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  const inp = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">{isEdit ? 'Edit Short Link' : 'New Short Link'}</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-5 h-5" /></button>
          </div>

          <div className="px-6 py-5 space-y-4">
            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Label <span className="text-slate-400 font-normal">(internal name)</span></label>
              <input className={inp} placeholder="e.g. Summer Draw 2025" value={form.title} onChange={(e) => set('title', e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Slug <span className="text-slate-400 font-normal">(lowercase, hyphens only)</span></label>
              <div className="flex items-center gap-0 rounded-lg border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500">
                <span className="px-3 py-2 bg-slate-50 text-slate-400 text-sm border-r border-slate-200 whitespace-nowrap">{BASE_URL}/s/</span>
                <input
                  className="flex-1 px-3 py-2 text-sm text-slate-900 focus:outline-none"
                  placeholder="summer-draw"
                  value={form.slug}
                  onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                />
              </div>
              {form.slug && (
                <p className="text-xs text-indigo-600 mt-1 font-mono">{shortUrl(form.slug)}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Destination URL</label>
              <input className={inp} placeholder="https://myluckywheels.com/raffle/..." value={form.destination} onChange={(e) => set('destination', e.target.value)} />
            </div>

            {isEdit && (
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-medium text-slate-800">Active</p>
                  <p className="text-xs text-slate-400">Inactive links return 404</p>
                </div>
                <button type="button" onClick={() => set('isActive', !form.isActive)} className={`transition-colors ${form.isActive ? 'text-indigo-600' : 'text-slate-300'}`}>
                  {form.isActive ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
            <button onClick={save} disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-40">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? 'Save Changes' : 'Create Link'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }
  return (
    <button onClick={copy} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors" title="Copy">
      {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

export default function ShortLinksPage() {
  const [links, setLinks]     = useState<ShortLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ShortLink | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setLinks(await adminApi.listShortLinks()); }
    catch { setError('Failed to load short links'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(link: ShortLink) {
    setToggling(link.id);
    try { await adminApi.updateShortLink(link.id, { isActive: !link.isActive }); await load(); }
    catch { setError('Failed to update'); }
    finally { setToggling(null); }
  }

  async function deleteLink(link: ShortLink) {
    if (!confirm(`Delete "${link.title || link.slug}"?`)) return;
    setDeleting(link.id);
    try { await adminApi.deleteShortLink(link.id); await load(); }
    catch { setError('Failed to delete'); }
    finally { setDeleting(null); }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Short Links</h1>
          <p className="text-sm text-slate-500 mt-0.5">Branded short URLs — <span className="font-mono text-indigo-600">{BASE_URL}/s/slug</span></p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 transition-colors">
            <Plus className="w-4 h-4" /> New Link
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-5 py-4 text-sm text-indigo-800 space-y-1">
        <p className="font-semibold">How it works</p>
        <ul className="text-xs text-indigo-700 space-y-0.5 list-disc list-inside">
          <li>Create a short link with a memorable slug — e.g. <span className="font-mono">{BASE_URL}/s/summer-draw</span></li>
          <li>Share it on social media, SMS, or print — it redirects to any destination URL.</li>
          <li>Click counts are tracked automatically on every visit.</li>
          <li>Deactivate a link at any time without deleting it.</li>
        </ul>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : links.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Link2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">No short links yet</p>
          <p className="text-slate-400 text-xs mt-1">Click "New Link" to create your first branded short URL</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Label</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Short URL</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Destination</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Clicks</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {links.map((link) => (
                <tr key={link.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{link.title || <span className="text-slate-400 italic">No label</span>}</p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">/s/{link.slug}</span>
                      <CopyButton text={shortUrl(link.slug)} />
                      <a href={shortUrl(link.slug)} target="_blank" rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </td>
                  <td className="px-5 py-4 hidden md:table-cell">
                    <p className="text-slate-500 text-xs truncate max-w-[200px]">{link.destination}</p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <MousePointerClick className="w-3.5 h-3.5 text-slate-400" />
                      {link.clicks.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <button onClick={() => toggleActive(link)} disabled={toggling === link.id}
                      className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${link.isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {toggling === link.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : link.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      {link.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => setEditing(link)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteLink(link)} disabled={deleting === link.id}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40">
                        {deleting === link.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && <Modal onClose={() => setShowAdd(false)} onSaved={load} />}
      {editing  && <Modal initial={editing} onClose={() => setEditing(null)} onSaved={load} />}
    </div>
  );
}
