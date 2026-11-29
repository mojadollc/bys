'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, ExternalLink, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { authApi, type Order } from '@/lib/auth/api';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

type BadgeVariant = 'orange' | 'green' | 'blue' | 'gray' | 'red' | 'purple';

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  PAID:      'green',
  PENDING:   'orange',
  FAILED:    'red',
  REFUNDED:  'blue',
  CANCELLED: 'gray',
};

export default function MyOrdersPage() {
  const [orders, setOrders]     = useState<Order[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [error, setError]       = useState('');

  async function load() {
    setLoading(true);
    try { setOrders(await authApi.getMyOrders()); }
    catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleRefund(orderId: string) {
    if (!confirm('Request a refund for this order?')) return;
    setRefunding(orderId);
    setError('');
    try {
      await authApi.refundOrder(orderId, 'Customer requested refund');
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Refund failed');
    } finally {
      setRefunding(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-1">My Orders</h1>
          <p className="text-dark-100">All raffle slot orders on your account.</p>
        </div>
        <button onClick={load} className="text-dark-300 hover:text-white transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <ShoppingBag className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No orders yet</h3>
          <p className="text-dark-200 mb-6">Reserve and confirm a slot to create your first order.</p>
          <Link href="/raffles" className="btn-primary">Browse Raffles</Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Raffle</th>
                  <th className="text-left px-5 py-3">Slot</th>
                  <th className="text-left px-5 py-3">Amount</th>
                  <th className="text-left px-5 py-3">Status</th>
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-white font-medium">{o.raffle?.title ?? o.raffleId}</p>
                      <p className="text-dark-300 text-xs">{o.raffle?.prizeDescription}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-brand-400 font-bold">#{o.slotNumber}</td>
                    <td className="px-5 py-4 text-white font-semibold">
                      ₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-4">
                      <Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'default'} />
                    </td>
                    <td className="px-5 py-4 text-dark-100">{formatDate(o.createdAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {o.raffle && (
                          <Link href={`/raffles/${o.raffleId}`} className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs">
                            View <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                        {o.status === 'PAID' && (
                          <button
                            onClick={() => handleRefund(o.id)}
                            disabled={refunding === o.id}
                            className="text-red-400 hover:text-red-300 text-xs transition-colors disabled:opacity-50"
                          >
                            {refunding === o.id ? 'Refunding…' : 'Refund'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-dark-400 text-xs text-center">
        ⚠️ Payments are simulated (Phase 5). No real money is charged.
      </p>
    </div>
  );
}
