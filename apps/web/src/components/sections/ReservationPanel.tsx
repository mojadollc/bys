'use client';
import { useState } from 'react';
import {
  Clock, CheckCircle2, XCircle, Ticket, Lock, ShoppingCart,
  Trash2, AlertTriangle, Info, Tag,
} from 'lucide-react';
import type { SlotReservation } from '@bys/types';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { authApi } from '@/lib/auth/api';
import { CheckoutConfirmModal } from '@/components/checkout/CheckoutConfirmModal';
import { useAuth } from '@/context/AuthContext';

interface CartPanelProps {
  raffleId: string;
  raffleTitle?: string;
  cart: number[];
  reservations: SlotReservation[];
  secondsLeft: number;
  ticketPrice: number;
  feePercent: number;
  feeFixedCents: number;
  calcDiscount: (pendingCount: number, subtotalCents: number) => { discountCents: number; discountLabel: string };
  onConfirmAll: () => Promise<void>;
  onRemove: (slot: number) => Promise<void>;
  onClearCart: () => Promise<void>;
  isAuthenticated: boolean;
  onLoginPrompt: () => void;
}

function formatSeconds(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function urgencyColor(s: number) {
  if (s > 180) return 'text-emerald-400';
  if (s > 60)  return 'text-amber-400';
  return 'text-red-400';
}
function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

// ── Main component ────────────────────────────────────────────────────────────
export function ReservationPanel({
  raffleId, raffleTitle, cart, reservations, secondsLeft, ticketPrice,
  feePercent, feeFixedCents, calcDiscount,
  onConfirmAll, onRemove, onClearCart,
  isAuthenticated, onLoginPrompt,
}: CartPanelProps) {
  const { user } = useAuth();
  const [paying, setPaying]           = useState(false);
  const [error, setError]             = useState('');
  const [paidSlots, setPaidSlots]     = useState<number[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const subtotalCents = ticketPrice * 100 * cart.length;

  const activeReservations = reservations.filter((r) => r.state === 'RESERVED');
  const isExpiring = secondsLeft > 0 && secondsLeft <= 60;
  const reservedSlotSet = new Set(reservations.map((r) => r.slotNumber));
  const confirmedInCart = cart.filter((s) => !reservedSlotSet.has(s));
  const pendingInCart   = cart.filter((s) => reservedSlotSet.has(s));

  const pendingSubtotal = ticketPrice * 100 * pendingInCart.length;
  const { discountCents, discountLabel } = calcDiscount(pendingInCart.length, pendingSubtotal);
  const discountedSub   = pendingSubtotal - discountCents;
  const pendingFee      = pendingInCart.length > 0
    ? Math.round(discountedSub * (feePercent / 100)) + feeFixedCents
    : 0;
  const pendingTotal    = discountedSub + pendingFee;

  async function handlePayAll(name?: string, email?: string) {
    if (!pendingInCart.length) return;
    setError('');
    setPaying(true);
    setShowConfirm(false);
    try {
      // If user edited their name/email in the modal, update profile silently
      if (name && email && user && (name !== user.name || email !== user.email)) {
        await authApi.updateProfile({ name, email }).catch(() => {});
      }
      const idempotencyKey = `${raffleId}-${pendingInCart.slice().sort((a, b) => a - b).join('-')}`;
      const result = await authApi.createOrder(raffleId, pendingInCart, idempotencyKey);
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      const allPaid = result.orders.every((o: { status: string }) => o.status === 'PAID');
      if (allPaid) {
        setPaidSlots(result.orders.map((o: { slotNumber: number }) => o.slotNumber));
        await onConfirmAll();
      } else {
        setError('Payment could not be initiated. Please try again or contact support.');
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  }

  // ── Not authenticated ─────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-brand-500" />
          <h3 className="text-slate-900 font-bold">Your Cart</h3>
        </div>
        <p className="text-slate-600 text-sm">Enter your name and email to reserve slots — no account needed.</p>
        <Button onClick={onLoginPrompt} className="w-full">Continue to Checkout</Button>
      </div>
    );
  }

  // ── Payment success ───────────────────────────────────────────────────────
  if (paidSlots.length > 0) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          <h3 className="text-slate-900 font-bold">Payment Confirmed!</h3>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
          <p className="text-emerald-700 text-sm font-semibold mb-2">{paidSlots.length} ticket{paidSlots.length > 1 ? 's' : ''} purchased</p>
          <div className="flex flex-wrap gap-1.5">
            {paidSlots.map((s) => (
              <span key={s} className="bg-emerald-100 text-emerald-700 text-xs font-mono px-2 py-0.5 rounded border border-emerald-200">
                #{s}
              </span>
            ))}
          </div>
        </div>
        <p className="text-slate-400 text-[10px] text-center">Good luck in the draw! 🎉</p>
      </div>
    );
  }

  // ── Empty cart ────────────────────────────────────────────────────────────
  if (!cart.length) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-5 h-5 text-brand-500" />
          <h3 className="text-slate-900 font-bold">Your Cart</h3>
        </div>
        <p className="text-slate-600 text-sm">
          Click any <span className="text-slate-900 font-medium">available</span> slot to add it to your cart.
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Ticket price</span>
            <span className="text-slate-900 font-bold">{fmt(ticketPrice * 100)}</span>
          </div>
          {feePercent > 0 && (
            <div className="flex justify-between text-slate-500 text-xs">
              <span className="flex items-center gap-1"><Info className="w-3 h-3" /> Payment fee</span>
              <span>{feePercent}% + {fmt(feeFixedCents)}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Cart with items ───────────────────────────────────────────────────────
  return (
    <div className="card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-brand-500" />
          <h3 className="text-slate-900 font-bold">Your Cart</h3>
          <span className="bg-brand-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
            {cart.length}
          </span>
        </div>
        <button onClick={onClearCart} className="text-slate-400 hover:text-red-500 transition-colors" title="Clear cart">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Timer */}
      {activeReservations.length > 0 && (
        <div className={cn('flex items-center gap-2 text-xs px-3 py-2 rounded-lg border', isExpiring
          ? 'bg-red-500/10 border-red-500/20 text-red-400'
          : 'bg-dark-700 border-dark-500 text-dark-200'
        )}>
          <Clock className="w-3.5 h-3.5 flex-shrink-0" />
          <span>
            {isExpiring ? '⚠️ Expiring soon! ' : 'Slots held for '}
            <span className={cn('font-black tabular-nums', urgencyColor(secondsLeft))}>
              {formatSeconds(secondsLeft)}
            </span>
          </span>
        </div>
      )}

      {/* Slot list */}
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {cart.map((slot) => {
          const isPaid = confirmedInCart.includes(slot);
          return (
            <div key={slot} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <Ticket className={cn('w-3.5 h-3.5', isPaid ? 'text-emerald-500' : 'text-brand-500')} />
                <span className="text-slate-900 text-sm font-mono font-bold">#{slot}</span>
                {isPaid && <span className="text-emerald-600 text-[9px] font-bold uppercase tracking-wide">Paid</span>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 text-xs">{fmt(ticketPrice * 100)}</span>
                {!isPaid && (
                  <button onClick={() => onRemove(slot)} className="text-slate-400 hover:text-red-500 transition-colors">
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Price breakdown */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>{cart.length} ticket{cart.length > 1 ? 's' : ''} total</span>
          <span className="text-slate-900">{fmt(subtotalCents)}</span>
        </div>
        {confirmedInCart.length > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-emerald-600">{confirmedInCart.length} already paid</span>
            <span className="text-emerald-600">−{fmt(confirmedInCart.length * ticketPrice * 100)}</span>
          </div>
        )}
        {discountCents > 0 && (
          <div className="flex justify-between text-xs">
            <span className="flex items-center gap-1 text-emerald-600">
              <Tag className="w-3 h-3" />
              {discountLabel || 'Multi-ticket discount'}
            </span>
            <span className="text-emerald-600">−{fmt(discountCents)}</span>
          </div>
        )}
        {pendingFee > 0 && (
          <div className="flex justify-between text-xs">
            <span className="flex items-center gap-1 text-slate-500">
              <Info className="w-3 h-3" />
              HitPay fee ({feePercent}% + {fmt(feeFixedCents)})
            </span>
            <span className="text-amber-600">+{fmt(pendingFee)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-200 pt-2 font-bold">
          <span className="text-slate-900">Due now</span>
          <span className="text-brand-600 text-base">{fmt(pendingTotal)}</span>
        </div>
      </div>

      {pendingInCart.length > activeReservations.length && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          Some slots are still being reserved. Please wait a moment.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs">
          <XCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
        </div>
      )}

      <Button
        onClick={() => setShowConfirm(true)}
        loading={paying}
        disabled={!pendingInCart.length || (secondsLeft === 0 && activeReservations.length > 0)}
        className="w-full py-3"
      >
        <ShoppingCart className="w-4 h-4" />
        {paying
          ? 'Redirecting to HitPay…'
          : !pendingInCart.length
          ? 'All slots paid ✓'
          : `Pay ${fmt(pendingTotal)} · ${pendingInCart.length} slot${pendingInCart.length > 1 ? 's' : ''}`}
      </Button>

      <p className="text-dark-400 text-[10px] text-center">
        Slots auto-release when timer reaches 0:00
      </p>

      {showConfirm && (
        <CheckoutConfirmModal
          slots={pendingInCart}
          totalCents={pendingTotal}
          defaultName={user?.name ?? ''}
          defaultEmail={user?.email ?? ''}
          raffleTitle={raffleTitle}
          onConfirm={handlePayAll}
          onClose={() => setShowConfirm(false)}
          loading={paying}
        />
      )}
    </div>
  );
}
