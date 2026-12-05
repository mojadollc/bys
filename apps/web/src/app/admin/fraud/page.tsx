'use client';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { adminApi, type FraudFlag } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

const STATUS_STYLE: Record<string, string> = {
  OPEN:      'bg-red-50 text-red-700 ring-red-200',
  REVIEWED:  'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DISMISSED: 'bg-slate-100 text-slate-500 ring-slate-200',
};

const FILTERS = ['OPEN', 'REVIEWED', 'DISMISSED', ''];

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

  useEffect(() => { load(filter); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
          <h1 className="text-2xl font-bold text-slate-900">Fraud Queue</h1>
          <p className="text-sm text-slate-500 mt-0.5">Auto-flagged accounts and orders for review</p>
        </div>
        <button onClick={() => load(filter)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="flex gap-1.5">
        {FILTERS.map((s) => (
          <button key={s} onClick={() => { setFilter(s); load(s); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === s
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : flags.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No flags in this queue</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-50">
          {flags.map((f) => (
            <div key={f.id} className="px-5 py-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_STYLE[f.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                      {f.status}
                    </span>
                    <span className="text-slate-400 text-xs">{formatDate(f.createdAt)}</span>
                  </div>
                  <p className="font-medium text-slate-900 text-sm">{f.reason}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{f.user?.name} · {f.user?.email}</p>
                  {f.reviewNote && <p className="text-slate-500 text-xs mt-1 italic">Note: {f.reviewNote}</p>}
                </div>
                {f.status === 'OPEN' && (
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => handle(f, false)} disabled={acting === f.id}
                      className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Review
                    </button>
                    <button onClick={() => handle(f, true)} disabled={acting === f.id}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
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
