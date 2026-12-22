'use client';
import { useEffect, useState } from 'react';
import {
  Loader2, RefreshCw, ShoppingBag, CreditCard, ChevronDown, ChevronUp,
  MapPin, Phone, Mail, Calendar, Clock, Hash, Receipt,
} from 'lucide-react';
import { adminApi, type AdminOrder } from '@/lib/auth/admin-api';

const STATUS_STYLE: Record<string, string> = {
  PAID:      'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING:   'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED:    'bg-red-50 text-red-700 ring-red-200',
  REFUNDED:  'bg-purple-50 text-purple-700 ring-purple-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
};

function pmLabel(method?: string | null): string {
  if (!method) return '—';
  const map: Record<string, string> = {
    CREDIT_CARD: 'Credit Card', DEBIT_CARD: 'Debit Card',
    EWALLET: 'eWallet', GCASH: 'GCash', MAYA: 'Maya', OVO: 'OVO',
    OVER_THE_COUNTER: 'OTC', VIRTUAL_ACCOUNT: 'Virtual Account', QR_CODE: 'QR Code',
    CARD: 'Card',
  };
  return map[method.toUpperCase()] ?? method.replace(/_/g, ' ');
}

function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

function fmtDatetime(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }),
    time: d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

const FILTERS = ['', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'];

function OrderRow({ o, onRefund, acting }: {
  o: AdminOrder;
  onRefund: (o: AdminOrder) => void;
  acting: boolean;
}) {
  const [open, setOpen] = useState(false);
  const attempt = o.paymentAttempts?.[0];
  const refund  = o.refunds?.[0];
  const created = fmtDatetime(o.createdAt);
  const paid    = o.paidAt ? fmtDatetime(o.paidAt) : null;
  const totalCents = o.amountCents + (o.feeCents ?? 0);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden mb-2 bg-white">
      {/* Summary row */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1">
          {/* User */}
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{o.user?.name ?? '—'}</p>
            <p className="text-slate-400 text-xs truncate">{o.user?.email}</p>
            {o.user?.phone && (
              <p className="text-slate-400 text-xs flex items-center gap-1">
                <Phone className="w-3 h-3" />{o.user.phone}
              </p>
            )}
          </div>

          {/* Raffle + slot */}
          <div className="min-w-0">
            <p className="text-slate-700 text-sm truncate">{o.raffle?.title ?? o.raffleId}</p>
            <p className="text-indigo-600 font-mono text-xs flex items-center gap-1">
              <Hash className="w-3 h-3" />Slot {o.slotNumber}
            </p>
          </div>

          {/* Amount + status */}
          <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5">
            <p className="font-bold text-slate-900">{fmt(totalCents)}</p>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ring-1 ${STATUS_STYLE[o.status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
              {o.status}
            </span>
          </div>
        </div>

        {/* Date + chevron */}
        <div className="flex-shrink-0 flex flex-col items-end gap-1 ml-2">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Calendar className="w-3 h-3" />{created.date}
          </span>
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3" />{created.time}
          </span>
          {open ? <ChevronUp className="w-4 h-4 text-slate-400 mt-1" /> : <ChevronDown className="w-4 h-4 text-slate-400 mt-1" />}
        </div>
      </button>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-slate-100 px-4 py-4 bg-slate-50 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

            {/* Transaction datetime */}
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-400 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" />Created</p>
              <p className="text-xs font-semibold text-slate-800">{created.date}</p>
              <p className="text-xs text-slate-500">{created.time}</p>
            </div>

            {paid && (
              <div className="bg-white border border-emerald-200 rounded-xl p-3">
                <p className="text-xs text-emerald-600 mb-1 flex items-center gap-1"><Clock className="w-3 h-3" />Paid at</p>
                <p className="text-xs font-semibold text-slate-800">{paid.date}</p>
                <p className="text-xs text-slate-500">{paid.time}</p>
              </div>
            )}

            {/* Amount breakdown */}
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-400 mb-1 flex items-center gap-1"><Receipt className="w-3 h-3" />Amount</p>
              <p className="text-xs text-slate-600">Ticket: <span className="font-semibold text-slate-800">{fmt(o.amountCents)}</span></p>
              {(o.feeCents ?? 0) > 0 && (
                <p className="text-xs text-slate-600">Fee: <span className="font-semibold text-slate-800">{fmt(o.feeCents)}</span></p>
              )}
              <p className="text-xs text-slate-600 border-t border-slate-100 mt-1 pt-1">
                Total: <span className="font-black text-slate-900">{fmt(totalCents)}</span>
              </p>
            </div>

            {/* Payment method */}
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-400 mb-1 flex items-center gap-1"><CreditCard className="w-3 h-3" />Payment</p>
              <p className="text-xs font-semibold text-slate-800">
                {attempt ? pmLabel(attempt.providerRef?.includes('_') ? attempt.providerRef.split('_')[0] : null) : '—'}
              </p>
              {attempt?.providerRef && (
                <p className="text-xs text-slate-400 font-mono truncate" title={attempt.providerRef}>
                  Ref: {attempt.providerRef.slice(0, 20)}{attempt.providerRef.length > 20 ? '…' : ''}
                </p>
              )}
              {o.providerOrderId && (
                <p className="text-xs text-slate-400 font-mono truncate" title={o.providerOrderId}>
                  Order: {o.providerOrderId.slice(0, 20)}{o.providerOrderId.length > 20 ? '…' : ''}
                </p>
              )}
            </div>
          </div>

          {/* IP + location */}
          {o.user?.lastIp && (
            <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span className="text-xs font-semibold text-slate-700">IP Address</span>
              </div>
              <span className="font-mono text-xs text-slate-800 bg-slate-100 px-2 py-0.5 rounded">{o.user.lastIp}</span>
              {(o.user.lastCity || o.user.lastCountry) && (
                <span className="text-xs text-slate-500">
                  {[o.user.lastCity, o.user.lastCountry].filter(Boolean).join(', ')}
                </span>
              )}
              <a
                href={`https://whatismyipaddress.com/ip/${o.user.lastIp}`}
                target="_blank" rel="noopener noreferrer"
                className="text-xs text-indigo-600 hover:underline ml-auto"
              >
                Lookup →
              </a>
            </div>
          )}

          {/* Contact */}
          <div className="flex flex-wrap gap-3">
            {o.user?.email && (
              <span className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                <Mail className="w-3 h-3 text-slate-400" />{o.user.email}
              </span>
            )}
            {o.user?.phone && (
              <span className="flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                <Phone className="w-3 h-3 text-slate-400" />{o.user.phone}
              </span>
            )}
          </div>

          {/* Refund info */}
          {refund && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 space-y-1">
              <p className="text-xs font-bold text-purple-700">Refund Issued</p>
              <p className="text-xs text-purple-600">{fmt(refund.amountCents)} · {refund.reason}</p>
              <p className="text-xs text-purple-400">{fmtDatetime(refund.createdAt).date} {fmtDatetime(refund.createdAt).time}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end">
            {o.status === 'PAID' && (
              <button
                onClick={() => onRefund(o)}
                disabled={acting}
                className="text-xs text-red-500 hover:text-red-700 font-semibold border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
              >
                {acting ? 'Processing…' : 'Issue Refund'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const PAGE_SIZES = [10, 25, 50, 100];

function Pagination({ page, totalPages, onPage }: {
  page: number; totalPages: number; onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;

  // Build page number list with ellipsis
  const pages: (number | '…')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('…');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('…');
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-center gap-1 flex-wrap">
      <button
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        ← Prev
      </button>

      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`ellipsis-${i}`} className="px-2 text-slate-400 text-xs">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p as number)}
            className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
              p === page
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onPage(page + 1)}
        disabled={page === totalPages}
        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        Next →
      </button>
    </div>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders]     = useState<AdminOrder[]>([]);
  const [filter, setFilter]     = useState('');
  const [loading, setLoading]   = useState(true);
  const [acting, setActing]     = useState<string | null>(null);
  const [error, setError]       = useState('');
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(25);

  async function load(s?: string) {
    setLoading(true);
    try { setOrders(await adminApi.listOrders(s || undefined)); }
    catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  // Reset to page 1 when filter or page size changes
  function applyFilter(s: string) {
    setFilter(s); setPage(1); load(s || undefined);
  }
  function applyPageSize(n: number) {
    setPageSize(n); setPage(1);
  }

  async function handleRefund(o: AdminOrder) {
    const reason = prompt('Refund reason:');
    if (!reason) return;
    setActing(o.id); setError('');
    try { await adminApi.adminRefund(o.id, reason); await load(filter || undefined); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(null); }
  }

  const totalRevenue = orders.filter((o) => o.status === 'PAID')
    .reduce((s, o) => s + o.amountCents + (o.feeCents ?? 0), 0);

  const totalPages  = Math.max(1, Math.ceil(orders.length / pageSize));
  const safePage    = Math.min(page, totalPages);
  const pageOrders  = orders.slice((safePage - 1) * pageSize, safePage * pageSize);
  const start       = orders.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end         = Math.min(safePage * pageSize, orders.length);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {orders.length} transactions · Revenue: <span className="font-semibold text-emerald-600">{fmt(totalRevenue)}</span>
          </p>
        </div>
        <button onClick={() => load(filter || undefined)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {/* Status filters */}
        <div className="flex gap-1.5 flex-wrap">
          {FILTERS.map((s) => (
            <button key={s} onClick={() => applyFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}>
              {s || 'All'}
            </button>
          ))}
        </div>

        {/* Page size selector */}
        <div className="flex items-center gap-1.5 ml-auto">
          <span className="text-xs text-slate-500">Show</span>
          {PAGE_SIZES.map((n) => (
            <button key={n} onClick={() => applyPageSize(n)}
              className={`w-10 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                pageSize === n
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
              }`}>
              {n}
            </button>
          ))}
        </div>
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
        <div className="space-y-4">
          {/* Range info */}
          <p className="text-xs text-slate-500">
            Showing {start}–{end} of {orders.length} orders
          </p>

          <div>
            {pageOrders.map((o) => (
              <OrderRow
                key={o.id}
                o={o}
                onRefund={handleRefund}
                acting={acting === o.id}
              />
            ))}
          </div>

          <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />

          {/* Bottom range info */}
          {totalPages > 1 && (
            <p className="text-xs text-slate-400 text-center">
              Page {safePage} of {totalPages}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
