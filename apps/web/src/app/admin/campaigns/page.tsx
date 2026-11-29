'use client';
import { useEffect, useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Loader2, RotateCcw } from 'lucide-react';
import { adminApi, type AdminCampaign } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

const STATUS_STYLE: Record<string, string> = {
  DRAFT:  'bg-slate-100 text-slate-600 ring-slate-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ENDED:  'bg-amber-50 text-amber-700 ring-amber-200',
};

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');

  async function load() {
    setLoading(true);
    try { setCampaigns(await adminApi.listCampaigns()); }
    catch { setError('Failed to load campaigns'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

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
          onClick={() => {
            const title = prompt('Title:'); if (!title) return;
            const subtitle = prompt('Subtitle:') ?? '';
            const description = prompt('Description:') ?? '';
            const imageUrl = prompt('Image URL:') ?? '';
            const ctaLabel = prompt('CTA Label:') ?? 'Learn More';
            const ctaHref = prompt('CTA URL:') ?? '/';
            adminApi.createCampaign({ title, subtitle, description, imageUrl, ctaLabel, ctaHref })
              .then(() => load()).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed'));
          }}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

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
                <button onClick={() => {
                  const title = prompt('New title:', c.title);
                  if (title) adminApi.updateCampaign(c.id, { title }).then(() => load());
                }} className="text-slate-400 hover:text-indigo-600 transition-colors">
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
    </div>
  );
}
