'use client';
import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { adminApi, type AdminOrder } from '@/lib/auth/admin-api';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

const STATUS_VARIANT: Record<string, 'green' | 'orange' | 'red' | 'blue' | 'gray'> = {
  PAID: 'green', PENDING: 'orange', FAILED: 'red', REFUNDED: 'blue', CANCELLED: 'gray',
};

export default function AdminOrdersPage() {
  const [orders, setOrders]   = useState<AdminOrder[]>([]);
  const [filter, setFilter]   = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing]   = useState<string | null>(null);
  const [error, setError]     = useState('');

  async function load(s?: string) {
    setLoading(true);
    try { setOrders(await adminApi.listOrders(s || undefined)); }
    catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleRefund(o: AdminOrder) {
    const reason = prompt('Refund reason:');
    if (!reason) return;
    setActing(o.id); setError('');
    try { await adminApi.adminRefund(o.id, reason); await load(filter || undefined); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(null); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white">Orders</h1>
        <button onClick={() => load(filter || undefined)} className="text-dark-300 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'].map((s) => (
          <button key={s} onClick={() => { setFilter(s); load(s || undefined); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === s ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-100 hover:text-white'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">User</th>
                  <th className="text-left px-5 py-3">Raffle / Slot</th>
                  <th className="text-left px-5 py-3">Amount</th>
                  <th className="text-left px-5 py-3">Status</th>
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50">
                    <td className="px-5 py-4">
                      <p className="text-white font-medium">{o.user?.name ?? '—'}</p>
                      <p className="text-dark-300 text-xs">{o.user?.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-white">{o.raffle?.title ?? o.raffleId}</p>
                      <p className="text-brand-400 font-mono text-xs">#{o.slotNumber}</p>
                    </td>
                    <td className="px-5 py-4 text-white font-semibold">{o.currency} ${(o.amountCents / 100).toFixed(2)}</td>
                    <td className="px-5 py-4"><Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'gray'} /></td>
                    <td className="px-5 py-4 text-dark-100">{formatDate(o.createdAt)}</td>
                    <td className="px-5 py-4">
                      {o.status === 'PAID' && (
                        <button onClick={() => handleRefund(o)} disabled={acting === o.id}
                          className="text-red-400 hover:text-red-300 text-xs disabled:opacity-50">
                          {acting === o.id ? '…' : 'Refund'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
