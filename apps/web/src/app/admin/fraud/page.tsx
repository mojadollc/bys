'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { adminApi, type FraudFlag } from '@/lib/auth/admin-api';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

const STATUS_VARIANT: Record<string, 'red' | 'green' | 'gray'> = {
  OPEN: 'red', REVIEWED: 'green', DISMISSED: 'gray',
};

export default function AdminFraudPage() {
  const [flags, setFlags]     = useState<FraudFlag[]>([]);
  const [filter, setFilter]   = useState('OPEN');
  const [loading, setLoading] = useState(true);
  const [acting, setActing]   = useState<string | null>(null);
  const [error, setError]     = useState('');

  async function load(s = 'OPEN') {
    setLoading(true);
    try { setFlags(await adminApi.listFlags(s || undefined)); }
    catch { setError('Failed to load flags'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(filter); }, []);

  async function handle(flag: FraudFlag, dismiss: boolean) {
    const note = prompt(dismiss ? 'Dismiss reason:' : 'Review note:');
    if (!note) return;
    setActing(flag.id); setError('');
    try { await adminApi.resolveFlag(flag.id, note, dismiss); await load(filter); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(null); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white">Fraud Queue</h1>
          <p className="text-dark-100">Auto-flagged accounts and orders for review.</p>
        </div>
        <button onClick={() => load(filter)} className="text-dark-300 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="flex gap-2">
        {['OPEN', 'REVIEWED', 'DISMISSED', ''].map((s) => (
          <button key={s} onClick={() => { setFilter(s); load(s); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === s ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-100 hover:text-white'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : flags.length === 0 ? (
        <div className="card p-12 text-center">
          <AlertTriangle className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <p className="text-white font-bold">No flags in this queue</p>
        </div>
      ) : (
        <div className="space-y-3">
          {flags.map((f) => (
            <div key={f.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge label={f.status} variant={STATUS_VARIANT[f.status] ?? 'gray'} />
                    <span className="text-dark-300 text-xs">{formatDate(f.createdAt)}</span>
                  </div>
                  <p className="text-white font-medium text-sm">{f.reason}</p>
                  <p className="text-dark-300 text-xs mt-1">{f.user?.name} · {f.user?.email}</p>
                  {f.reviewNote && <p className="text-dark-200 text-xs mt-1 italic">Note: {f.reviewNote}</p>}
                </div>
                {f.status === 'OPEN' && (
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => handle(f, false)} disabled={acting === f.id}
                      className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 disabled:opacity-50">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Review
                    </button>
                    <button onClick={() => handle(f, true)} disabled={acting === f.id}
                      className="flex items-center gap-1 text-xs text-dark-300 hover:text-white disabled:opacity-50">
                      <XCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
