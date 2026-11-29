'use client';
import { useEffect, useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { adminApi, type AdminCampaign } from '@/lib/auth/admin-api';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

const STATUS_VARIANT: Record<string, 'gray' | 'green' | 'orange'> = {
  DRAFT: 'gray', ACTIVE: 'green', ENDED: 'orange',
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
        <h1 className="text-3xl font-black text-white">Campaigns</h1>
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
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : campaigns.length === 0 ? (
        <div className="card p-12 text-center">
          <Megaphone className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <p className="text-white font-bold">No campaigns yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className="card p-5 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge label={c.status} variant={STATUS_VARIANT[c.status] ?? 'gray'} />
                  {c.badge && <Badge label={c.badge} variant="orange" />}
                </div>
                <p className="text-white font-bold">{c.title}</p>
                <p className="text-dark-300 text-xs">{c.subtitle}</p>
                {c.endsAt && <p className="text-dark-400 text-xs mt-1">Ends: {formatDate(c.endsAt)}</p>}
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button onClick={() => handleStatusCycle(c)} className="text-brand-400 hover:text-brand-300 text-xs">
                  Cycle Status
                </button>
                <button onClick={() => {
                  const title = prompt('New title:', c.title);
                  if (title) adminApi.updateCampaign(c.id, { title }).then(() => load());
                }} className="text-dark-300 hover:text-white">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleDelete(c)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
