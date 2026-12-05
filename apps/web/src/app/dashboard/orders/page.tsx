'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShoppingBag, ExternalLink, Loader2, RefreshCw,
  AlertTriangle, Clock, CreditCard, CheckCircle2, XCircle, X, Calendar,
} from 'lucide-react';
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

const STATUS_ICON: Record<string, React.ReactNode> = {
  PAID:      <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  PENDING:   <Clock className="w-4 h-4 text-amber-400 animate-pulse" />,
  FAILED:    <XCircle className="w-4 h-4 text-red-400" />,
  REFUNDED:  <RefreshCw className="w-4 h-4 text-blue-400" />,
  CANCELLED: <XCircle className="w-4 h-4 text-dark-300" />,
};

// Matches SLOT_TTL_SECONDS default (3 min) — kept in sync with server
const HOLD_MINUTES = 3;

function PendingOrderBanner({ order, onRetry, onExpired }: { order: Order; onRetry: (id: string) => void; onExpired: () => void }) {
  const createdAt   = new Date(order.createdAt).getTime();
  const expiresAt   = createdAt + HOLD_MINUTES * 60 * 1000;
  const [msLeft, setMsLeft] = useState(() => Math.max(0, expiresAt - Date.now()));

  useEffect(() => {
    const t = setInterval(() => {
      const left = Math.max(0, expiresAt - Date.now());
      setMsLeft(left);
      if (left === 0) { clearInterval(t); setTimeout(onExpired, 2000); }
    }, 1000);
    return () => clearInterval(t);
  }, [expiresAt, onExpired]);

  const minsLeft = Math.floor(msLeft / 60000);
  const secsLeft = Math.floor((msLeft % 60000) / 1000);
  const expired  = msLeft === 0;

  return (
    <div className={`rounded-2xl border p-4 space-y-3 ${
      expired ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'
    }`}>
      <div className="flex items-start gap-3">
        <Clock className={`w-5 h-5 flex-shrink-0 mt-0.5 ${expired ? 'text-red-400' : 'text-amber-400 animate-pulse'}`} />
        <div className="flex-1">
          <p className={`font-bold text-sm ${expired ? 'text-red-300' : 'text-amber-300'}`}>
            {expired ? 'Slot Released — Payment Window Expired' : 'Awaiting Payment'}
          </p>
          <p className="text-white/60 text-xs mt-0.5">
            {expired
              ? `Slot #${order.slotNumber} has been released back to the pool.`
              : `Slot #${order.slotNumber} is held for you. Complete payment before the timer runs out.`}
          </p>
        </div>
        {!expired && (
          <div className="flex-shrink-0 text-right">
            <p className="text-amber-400 font-black text-lg tabular-nums leading-none">
              {minsLeft}:{String(secsLeft).padStart(2, '0')}
            </p>
            <p className="text-white/40 text-[10px]">remaining</p>
          </div>
        )}
      </div>
      {!expired && (
        <button onClick={() => onRetry(order.id)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold text-sm active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(245,158,11,0.3)]">
          <CreditCard className="w-4 h-4" />
          Complete Payment — ₱{((order.amountCents + (order.feeCents ?? 0)) / 100).toLocaleString('en-PH')}
        </button>
      )}
      {expired && (
        <Link href={`/raffles/${order.raffleId}`}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-dark-700 border border-dark-500 text-white font-semibold text-sm active:scale-[0.98] transition-all">
          Reserve a New Slot →
        </Link>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  const [orders,    setOrders]    = useState<Order[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [retrying,  setRetrying]  = useState<string | null>(null);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [error,     setError]     = useState('');
  const [showBanner, setShowBanner] = useState(false);

  const searchParams = useSearchParams();
  const router       = useRouter();

  useEffect(() => {
    if (searchParams.get('payment') === 'success') {
      setShowBanner(true);
      router.replace('/dashboard/orders', { scroll: false });
    }
  }, [searchParams, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try { setOrders(await authApi.getMyOrders()); }
    catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load]);

  async function handleRetryPayment(orderId: string) {
    setRetrying(orderId); setError('');
    try {
      const result = await authApi.getPaymentUrl(orderId);
      if (result.paymentUrl) window.location.href = result.paymentUrl;
      else await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not retrieve payment link');
    } finally { setRetrying(null); }
  }

  async function handleRefund(orderId: string) {
    if (!confirm('Request a refund for this order?')) return;
    setRefunding(orderId); setError('');
    try { await authApi.refundOrder(orderId, 'Customer requested refund'); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Refund failed'); }
    finally { setRefunding(null); }
  }

  const HOLD_MS = HOLD_MINUTES * 60 * 1000;
  const pendingOrders = orders.filter((o) =>
    o.status === 'PENDING' && Date.now() - new Date(o.createdAt).getTime() < HOLD_MS
  );
  const otherOrders = orders.filter((o) => o.status !== 'PENDING');

  return (
    <div className="space-y-5 md:space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white">My Orders</h1>
          <p className="text-dark-300 text-sm mt-0.5">All raffle slot orders on your account.</p>
        </div>
        <button onClick={load} className="w-9 h-9 rounded-xl bg-dark-700 flex items-center justify-center text-dark-300 active:bg-dark-600 hover:text-white transition-colors" title="Refresh">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Payment success banner */}
      {showBanner && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-emerald-300 font-bold text-sm">Payment successful! 🎉</p>
            <p className="text-emerald-400/80 text-xs mt-0.5">Your ticket is confirmed. A receipt has been sent to your email. You can view your ticket details below.</p>
          </div>
          <button onClick={() => setShowBanner(false)} className="text-emerald-500/60 hover:text-emerald-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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
        <>
          {pendingOrders.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                <h2 className="text-white font-bold text-sm uppercase tracking-wider">
                  Action Required — {pendingOrders.length} Pending Payment{pendingOrders.length > 1 ? 's' : ''}
                </h2>
              </div>
              {pendingOrders.map((o) => (
                <PendingOrderBanner key={o.id} order={o}
                  onRetry={retrying ? () => {} : handleRetryPayment}
                  onExpired={load} />
              ))}
            </div>
          )}

          {otherOrders.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-dark-200 uppercase tracking-wider">Order History</h2>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {otherOrders.map((o) => (
                  <div key={o.id} className="card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm truncate">{o.raffle?.title ?? o.raffleId}</p>
                        <p className="text-dark-300 text-xs truncate">{o.raffle?.prizeDescription}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {STATUS_ICON[o.status]}
                        <Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'gray'} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-dark-400 text-[10px] uppercase tracking-wider">Slot</p>
                        <p className="text-brand-400 font-black font-mono">#{o.slotNumber}</p>
                      </div>
                      <div>
                        <p className="text-dark-400 text-[10px] uppercase tracking-wider">Amount</p>
                        <p className="text-white font-bold text-sm">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-dark-400 text-[10px] uppercase tracking-wider">Draw Date</p>
                        <p className="text-white text-xs font-medium flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-brand-400" />
                          {o.raffle?.drawDate ? formatDate(o.raffle.drawDate) : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-dark-600">
                      <p className="text-dark-400 text-xs">{formatDate(o.createdAt)}</p>
                      <div className="flex items-center gap-3">
                        {o.raffle && <Link href={`/raffles/${o.raffleId}`} className="text-brand-400 text-xs font-semibold flex items-center gap-1">View Raffle <ExternalLink className="w-3 h-3" /></Link>}
                        {o.status === 'PAID' && <button onClick={() => handleRefund(o.id)} disabled={refunding === o.id} className="text-red-400 text-xs font-semibold disabled:opacity-50">{refunding === o.id ? 'Refunding…' : 'Refund'}</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                        <th className="text-left px-5 py-3">Raffle</th>
                        <th className="text-left px-5 py-3">Slot</th>
                        <th className="text-left px-5 py-3">Amount</th>
                        <th className="text-left px-5 py-3">Draw Date</th>
                        <th className="text-left px-5 py-3">Status</th>
                        <th className="text-left px-5 py-3">Ordered</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {otherOrders.map((o) => (
                        <tr key={o.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50 transition-colors">
                          <td className="px-5 py-4">
                            <p className="text-white font-medium">{o.raffle?.title ?? o.raffleId}</p>
                            <p className="text-dark-300 text-xs">{o.raffle?.prizeDescription}</p>
                          </td>
                          <td className="px-5 py-4 font-mono text-brand-400 font-bold">#{o.slotNumber}</td>
                          <td className="px-5 py-4 text-white font-semibold">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
                          <td className="px-5 py-4">
                            <span className="flex items-center gap-1.5 text-dark-100">
                              <Calendar className="w-3.5 h-3.5 text-brand-400" />
                              {o.raffle?.drawDate ? formatDate(o.raffle.drawDate) : '—'}
                            </span>
                          </td>
                          <td className="px-5 py-4"><div className="flex items-center gap-1.5">{STATUS_ICON[o.status]}<Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'gray'} /></div></td>
                          <td className="px-5 py-4 text-dark-100">{formatDate(o.createdAt)}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {o.raffle && <Link href={`/raffles/${o.raffleId}`} className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs">View <ExternalLink className="w-3 h-3" /></Link>}
                              {o.status === 'PAID' && <button onClick={() => handleRefund(o.id)} disabled={refunding === o.id} className="text-red-400 hover:text-red-300 text-xs disabled:opacity-50">{refunding === o.id ? 'Refunding…' : 'Refund'}</button>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5 space-y-3">
        <h3 className="text-white font-bold text-sm flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-500" /> How Slot Holds Work
        </h3>
        <div className="space-y-2 text-xs text-dark-200 leading-relaxed">
          <p><span className="text-amber-400 font-semibold">When you select a slot</span> — it is held exclusively for you for <span className="text-white font-semibold">{HOLD_MINUTES} minutes</span>. No one else can take it during this window.</p>
          <p><span className="text-emerald-400 font-semibold">When you complete payment</span> — the slot is permanently confirmed as yours and a ticket is issued for the draw.</p>
          <p><span className="text-red-400 font-semibold">If you don&apos;t pay within {HOLD_MINUTES} minutes</span> — the slot is automatically released back to the pool so other buyers can take it.</p>
        </div>
      </div>
    </div>
  );
}

type BadgeVariant = 'orange' | 'green' | 'blue' | 'gray' | 'red' | 'purple';

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  PAID:      'green',
  PENDING:   'orange',
  FAILED:    'red',
  REFUNDED:  'blue',
  CANCELLED: 'gray',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  PAID:      <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  PENDING:   <Clock className="w-4 h-4 text-amber-400 animate-pulse" />,
  FAILED:    <XCircle className="w-4 h-4 text-red-400" />,
  REFUNDED:  <RefreshCw className="w-4 h-4 text-blue-400" />,
  CANCELLED: <XCircle className="w-4 h-4 text-dark-300" />,
};

// How long a PENDING order is held before auto-release (matches server reconciliation: 10 min)
const HOLD_MINUTES = 10;

function PendingOrderBanner({ order, onRetry, onExpired }: { order: Order; onRetry: (id: string) => void; onExpired: () => void }) {
  const createdAt   = new Date(order.createdAt).getTime();
  const expiresAt   = createdAt + HOLD_MINUTES * 60 * 1000;
  const [msLeft, setMsLeft] = useState(() => Math.max(0, expiresAt - Date.now()));

  useEffect(() => {
    const t = setInterval(() => {
      const left = Math.max(0, expiresAt - Date.now());
      setMsLeft(left);
      if (left === 0) { clearInterval(t); setTimeout(onExpired, 2000); }
    }, 1000);
    return () => clearInterval(t);
  }, [expiresAt, onExpired]);

  const minsLeft = Math.floor(msLeft / 60000);
  const secsLeft = Math.floor((msLeft % 60000) / 1000);
  const expired  = msLeft === 0;

  return (
    <div className={`rounded-2xl border p-4 space-y-3 ${expired
      ? 'bg-red-500/5 border-red-500/20'
      : 'bg-amber-500/5 border-amber-500/20'}`}>

      <div className="flex items-start gap-3">
        <Clock className={`w-5 h-5 flex-shrink-0 mt-0.5 ${expired ? 'text-red-400' : 'text-amber-400 animate-pulse'}`} />
        <div className="flex-1">
          <p className={`font-bold text-sm ${expired ? 'text-red-300' : 'text-amber-300'}`}>
            {expired ? 'Slot Released — Payment Window Expired' : 'Awaiting Payment'}
          </p>
          <p className="text-white/60 text-xs mt-0.5">
            {expired
              ? `Slot #${order.slotNumber} has been released back to the pool. You can reserve it again.`
              : `Slot #${order.slotNumber} is held for you. Complete payment before the timer runs out.`}
          </p>
        </div>
        {!expired && (
          <div className="flex-shrink-0 text-right">
            <p className="text-amber-400 font-black text-lg tabular-nums leading-none">
              {minsLeft}:{String(secsLeft).padStart(2, '0')}
            </p>
            <p className="text-white/40 text-[10px]">remaining</p>
          </div>
        )}
      </div>

      {!expired && (
        <button
          onClick={() => onRetry(order.id)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                     bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold text-sm
                     active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(245,158,11,0.3)]"
        >
          <CreditCard className="w-4 h-4" />
          Complete Payment — ₱{((order.amountCents + (order.feeCents ?? 0)) / 100).toLocaleString('en-PH')}
        </button>
      )}

      {expired && (
        <Link
          href={`/raffles/${order.raffleId}`}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                     bg-dark-700 border border-dark-500 text-white font-semibold text-sm
                     active:scale-[0.98] transition-all"
        >
          Reserve a New Slot →
        </Link>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  const [orders,    setOrders]    = useState<Order[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [retrying,  setRetrying]  = useState<string | null>(null);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [error,     setError]     = useState('');

  async function load() {
    setLoading(true);
    try { setOrders(await authApi.getMyOrders()); }
    catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    // Poll every 30s so released/cancelled orders disappear automatically
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, []);

  // Re-fetch HitPay payment URL for a PENDING order and redirect
  async function handleRetryPayment(orderId: string) {
    setRetrying(orderId);
    setError('');
    try {
      const result = await authApi.getPaymentUrl(orderId);
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
      } else {
        // Mock provider confirmed it immediately
        await load();
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not retrieve payment link');
    } finally {
      setRetrying(null);
    }
  }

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

  const HOLD_MS = HOLD_MINUTES * 60 * 1000;
  const pendingOrders = orders.filter((o) => {
    if (o.status !== 'PENDING') return false;
    // Hide if older than the hold window — cron hasn't swept it yet
    return Date.now() - new Date(o.createdAt).getTime() < HOLD_MS;
  });
  const otherOrders   = orders.filter((o) => o.status !== 'PENDING');

  return (
    <div className="space-y-5 md:space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white">My Orders</h1>
          <p className="text-dark-300 md:text-dark-100 text-sm mt-0.5">All raffle slot orders on your account.</p>
        </div>
        <button onClick={load} className="w-9 h-9 rounded-xl bg-dark-700 flex items-center justify-center text-dark-300 active:bg-dark-600 md:hover:text-white transition-colors" title="Refresh">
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
        <>
          {/* ── Pending orders — action required ── */}
          {pendingOrders.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                <h2 className="text-white font-bold text-sm uppercase tracking-wider">
                  Action Required — {pendingOrders.length} Pending Payment{pendingOrders.length > 1 ? 's' : ''}
                </h2>
              </div>
              {pendingOrders.map((o) => (
                <PendingOrderBanner
                  key={o.id}
                  order={o}
                  onRetry={retrying ? () => {} : handleRetryPayment}
                  onExpired={load}
                />
              ))}
            </div>
          )}

          {/* ── Order history: cards on mobile, table on desktop ── */}
          {otherOrders.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm md:text-base font-bold text-dark-200 uppercase tracking-wider">Order History</h2>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {otherOrders.map((o) => (
                  <div key={o.id} className="card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm truncate">{o.raffle?.title ?? o.raffleId}</p>
                        <p className="text-dark-300 text-xs truncate">{o.raffle?.prizeDescription}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {STATUS_ICON[o.status]}
                        <Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'gray'} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="text-dark-400 text-[10px] uppercase tracking-wider">Slot</p>
                          <p className="text-brand-400 font-black font-mono">#{o.slotNumber}</p>
                        </div>
                        <div>
                          <p className="text-dark-400 text-[10px] uppercase tracking-wider">Amount</p>
                          <p className="text-white font-bold text-sm">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {o.raffle && <Link href={`/raffles/${o.raffleId}`} className="text-brand-400 text-xs font-semibold flex items-center gap-1">View <ExternalLink className="w-3 h-3" /></Link>}
                        {o.status === 'PAID' && <button onClick={() => handleRefund(o.id)} disabled={refunding === o.id} className="text-red-400 text-xs font-semibold disabled:opacity-50">{refunding === o.id ? 'Refunding…' : 'Refund'}</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block card overflow-hidden">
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
                      {otherOrders.map((o) => (
                        <tr key={o.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50 transition-colors">
                          <td className="px-5 py-4"><p className="text-white font-medium">{o.raffle?.title ?? o.raffleId}</p><p className="text-dark-300 text-xs">{o.raffle?.prizeDescription}</p></td>
                          <td className="px-5 py-4 font-mono text-brand-400 font-bold">#{o.slotNumber}</td>
                          <td className="px-5 py-4 text-white font-semibold">₱{(o.amountCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td>
                          <td className="px-5 py-4"><div className="flex items-center gap-1.5">{STATUS_ICON[o.status]}<Badge label={o.status} variant={STATUS_VARIANT[o.status] ?? 'gray'} /></div></td>
                          <td className="px-5 py-4 text-dark-100">{formatDate(o.createdAt)}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {o.raffle && <Link href={`/raffles/${o.raffleId}`} className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs">View <ExternalLink className="w-3 h-3" /></Link>}
                              {o.status === 'PAID' && <button onClick={() => handleRefund(o.id)} disabled={refunding === o.id} className="text-red-400 hover:text-red-300 text-xs disabled:opacity-50">{refunding === o.id ? 'Refunding…' : 'Refund'}</button>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* How slot holds work */}
      <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5 space-y-3">
        <h3 className="text-white font-bold text-sm flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-500" /> How Slot Holds Work
        </h3>
        <div className="space-y-2 text-xs text-dark-200 leading-relaxed">
          <p>
            <span className="text-amber-400 font-semibold">When you select a slot</span> — it is held exclusively for you for <span className="text-white font-semibold">{HOLD_MINUTES} minutes</span>. No one else can take it during this window.
          </p>
          <p>
            <span className="text-emerald-400 font-semibold">When you complete payment</span> — the slot is permanently confirmed as yours and a ticket is issued for the draw.
          </p>
          <p>
            <span className="text-red-400 font-semibold">If you don't pay within {HOLD_MINUTES} minutes</span> — the slot is automatically released back to the pool so other buyers can take it.
          </p>
        </div>
      </div>
    </div>
  );
}
