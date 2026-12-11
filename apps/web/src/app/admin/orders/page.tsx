'use client';
import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, ShoppingBag, CreditCard } from 'lucide-react';
import { adminApi, type AdminOrder } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

const STATUS_STYLE: Record<string, string> = {
  PAID:      'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING:   'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED:    'bg-red-50 text-red-700 ring-red-200',
  REFUNDED:  'bg-purple-50 text-purple-700 ring-purple-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
};

function pmLabel(method?: string): string {
  if (!method) return 'Xendit';
  const map: Record<string, string> = {
    CREDIT_CARD: 'Card', DEBIT_CARD: 'Card',
    EWALLET: 'eWallet', GCASH: 'GCash', MAYA: 'Maya', OVO: 'OVO',
    OVER_THE_COUNTER: 'OTC', VIRTUAL_ACCOUNT: 'VA', QR_CODE: 'QR',
    CARD: 'Card',
  };
  return map[method.toUpperCase()] ?? method.replace(/_/g, ' ');
}

const FILTERS = ['', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'];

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
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track and manage all transactions</p>
        </div>
        <button onClick={() => load(filter || undefined)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {FILTERS.map((s) => (
          <button key={s} onClick={() => { setFilter(s); load(s || undefined); }}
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
      ) : orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No orders found</p>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-2 lg:hidden">
            {orders.map((o) => (
              <div key={o.id} className="bg-white border border-slate-200 rounded-2xl px-4 py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{o.user?.name ?? '—'}</p>
                    <p className="text-slate-400 text-xs truncate">{o.user?.email}</p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 flex-shrink-0 ${STATUS_STYLE[o.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                    {o.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-700 truncate">{o.raffle?.title ?? o.raffleId}</p>
                    <p className="text-indigo-600 font-mono text-xs">#{o.slotNumber} · {formatDate(o.createdAt)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-slate-900">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <CreditCard className="w-3 h-3" />{pmLabel((o as {paymentMethod?: string}).paymentMethod)}
                    </span>
                    {o.status === 'PAID' && (
                      <button onClick={() => handleRefund(o)} disabled={acting === o.id}
                        className="text-xs text-red-500 font-medium disabled:opacity-40 touch-manipulation">
                        {acting === o.id ? '…' : 'Refund'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Raffle / Slot</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Method</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{o.user?.name ?? '—'}</p>
                        <p className="text-slate-400 text-xs">{o.user?.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-slate-700">{o.raffle?.title ?? o.raffleId}</p>
                        <p className="text-indigo-600 font-mono text-xs">#{o.slotNumber}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                          <CreditCard className="w-3 h-3" />{pmLabel((o as {paymentMethod?: string}).paymentMethod)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_STYLE[o.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{o.status}</span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 text-xs">{formatDate(o.createdAt)}</td>
                      <td className="px-5 py-4 text-right">
                        {o.status === 'PAID' && (
                          <button onClick={() => handleRefund(o)} disabled={acting === o.id}
                            className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-40">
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
        </>
      )}
    </div>
  );
}
