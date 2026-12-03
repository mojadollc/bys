'use client';
import { useState } from 'react';
import {
  Clock, CheckCircle2, XCircle, Ticket, Lock, ShoppingCart,
  Trash2, AlertTriangle, Info, Mail, Phone, ArrowRight, Tag,
} from 'lucide-react';
import type { SlotReservation } from '@bys/types';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { authApi } from '@/lib/auth/api';
import { useAuth } from '@/context/AuthContext';

interface CartPanelProps {
  raffleId: string;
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

// ── Inline profile verification gate ─────────────────────────────────────────
function VerificationGate({ needsEmail, needsPhone }: { needsEmail: boolean; needsPhone: boolean }) {
  const { user } = useAuth();

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-300 text-sm font-semibold">Profile verification required</p>
          <p className="text-amber-400/80 text-xs mt-0.5">
            To purchase tickets you must verify your{' '}
            {[needsEmail && 'email address', needsPhone && 'phone number'].filter(Boolean).join(' and ')}.
          </p>
        </div>
      </div>

      {needsEmail && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-dark-700 border border-dark-500">
          <Mail className="w-4 h-4 text-brand-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{user?.email}</p>
            <p className="text-dark-300 text-xs">Not verified</p>
          </div>
          <a
            href="/auth/verify-email"
            className="flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors flex-shrink-0"
          >
            Verify <ArrowRight className="w-3 h-3" />
          </a>
        </div>
      )}

      {needsPhone && (
        <a
          href="/auth/verify-phone"
          className="flex items-center gap-2 p-2.5 rounded-lg bg-dark-700 border border-dark-500 hover:border-brand-500/40 transition-colors"
        >
          <Phone className="w-4 h-4 text-brand-400 flex-shrink-0" />
          <span className="flex-1 text-dark-200 text-xs">Add &amp; verify phone number</span>
          <ArrowRight className="w-3.5 h-3.5 text-brand-400" />
        </a>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export function ReservationPanel({
  raffleId, cart, reservations, secondsLeft, ticketPrice,
  feePercent, feeFixedCents, calcDiscount,
  onConfirmAll, onRemove, onClearCart,
  isAuthenticated, onLoginPrompt,
}: CartPanelProps) {
  const { user } = useAuth();
  const [paying, setPaying]       = useState(false);
  const [error, setError]         = useState('');
  const [paidSlots, setPaidSlots] = useState<number[]>([]);

  const subtotalCents = ticketPrice * 100 * cart.length;

  const activeReservations = reservations.filter((r) => r.state === 'RESERVED');
  const isExpiring = secondsLeft > 0 && secondsLeft <= 60;
  // reservations now only contains RESERVED ones (API fix) — confirmed = cart slots not in reservations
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

  // ── Verification checks ───────────────────────────────────────────────────
  const needsEmailVerification = isAuthenticated && user != null && !user.isEmailVerified;
  const needsPhone             = isAuthenticated && user != null && !user.phone?.trim();
  const isProfileIncomplete    = needsEmailVerification || needsPhone;

  async function handlePayAll() {
    if (!pendingInCart.length || isProfileIncomplete) return;
    setError('');
    setPaying(true);
    try {
      // Stable key: same cart always maps to same key so idempotency works correctly.
      // No Date.now() — that would create a new order on every click.
      const idempotencyKey = `${raffleId}-${pendingInCart.slice().sort((a,b)=>a-b).join('-')}`;
      const result = await authApi.createOrder(raffleId, pendingInCart, idempotencyKey);
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      // Only treat null paymentUrl as success when mock provider confirmed the orders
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
          <h3 className="text-white font-bold">Your Cart</h3>
        </div>
        <p className="text-dark-100 text-sm">Sign in to select slots and purchase tickets.</p>
        <Button onClick={onLoginPrompt} className="w-full">Sign In to Buy</Button>
      </div>
    );
  }

  // ── Payment success ───────────────────────────────────────────────────────
  if (paidSlots.length > 0) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          <h3 className="text-white font-bold">Payment Confirmed!</h3>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 space-y-2">
          <p className="text-emerald-400 text-sm font-semibold mb-2">{paidSlots.length} ticket{paidSlots.length > 1 ? 's' : ''} purchased</p>
          <div className="flex flex-wrap gap-1.5">
            {paidSlots.map((s) => (
              <span key={s} className="bg-emerald-500/20 text-emerald-300 text-xs font-mono px-2 py-0.5 rounded">
                #{s}
              </span>
            ))}
          </div>
        </div>
        <p className="text-dark-400 text-[10px] text-center">Good luck in the draw! 🎉</p>
      </div>
    );
  }

  // ── Empty cart ────────────────────────────────────────────────────────────
  if (!cart.length) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-5 h-5 text-brand-500" />
          <h3 className="text-white font-bold">Your Cart</h3>
        </div>

        {isProfileIncomplete && (
          <VerificationGate needsEmail={needsEmailVerification} needsPhone={needsPhone} />
        )}

        <p className="text-dark-100 text-sm">
          Click any <span className="text-white font-medium">available</span> slot to add it to your cart. You can select multiple.
        </p>
        <div className="bg-dark-700 border border-dark-500 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-dark-100">
            <span>Ticket price</span>
            <span className="text-white font-bold">{fmt(ticketPrice * 100)}</span>
          </div>
          {feePercent > 0 && (
            <div className="flex justify-between text-dark-100 text-xs">
              <span className="flex items-center gap-1">
                <Info className="w-3 h-3" /> Payment fee
              </span>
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
          <h3 className="text-white font-bold">Your Cart</h3>
          <span className="bg-brand-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
            {cart.length}
          </span>
        </div>
        <button onClick={onClearCart} className="text-dark-400 hover:text-red-400 transition-colors" title="Clear cart">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Verification gate — shown above everything when profile is incomplete */}
      {isProfileIncomplete && (
        <VerificationGate needsEmail={needsEmailVerification} needsPhone={needsPhone} />
      )}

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
            <div key={slot} className="flex items-center justify-between bg-dark-700 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <Ticket className={cn('w-3.5 h-3.5', isPaid ? 'text-emerald-400' : 'text-brand-400')} />
                <span className="text-white text-sm font-mono font-bold">#{slot}</span>
                {isPaid && <span className="text-emerald-400 text-[9px] font-bold uppercase tracking-wide">Paid</span>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-dark-200 text-xs">{fmt(ticketPrice * 100)}</span>
                {!isPaid && (
                  <button onClick={() => onRemove(slot)} className="text-dark-400 hover:text-red-400 transition-colors">
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Price breakdown */}
      <div className="bg-dark-700 border border-dark-500 rounded-xl p-4 space-y-2 text-sm">
        <div className="flex justify-between text-dark-100">
          <span>{cart.length} ticket{cart.length > 1 ? 's' : ''} total</span>
          <span className="text-white">{fmt(subtotalCents)}</span>
        </div>
        {confirmedInCart.length > 0 && (
          <div className="flex justify-between text-dark-100 text-xs">
            <span className="text-emerald-400">{confirmedInCart.length} already paid</span>
            <span className="text-emerald-400">−{fmt(confirmedInCart.length * ticketPrice * 100)}</span>
          </div>
        )}
        {discountCents > 0 && (
          <div className="flex justify-between text-dark-100 text-xs">
            <span className="flex items-center gap-1 text-emerald-400">
              <Tag className="w-3 h-3" />
              {discountLabel || 'Multi-ticket discount'}
            </span>
            <span className="text-emerald-400">−{fmt(discountCents)}</span>
          </div>
        )}
        {pendingFee > 0 && (
          <div className="flex justify-between text-dark-100 text-xs">
            <span className="flex items-center gap-1">
              <Info className="w-3 h-3" />
              HitPay fee ({feePercent}% + {fmt(feeFixedCents)})
            </span>
            <span className="text-amber-400">+{fmt(pendingFee)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-dark-500 pt-2 font-bold">
          <span className="text-white">Due now</span>
          <span className="text-brand-400 text-base">{fmt(pendingTotal)}</span>
        </div>
      </div>

      {pendingInCart.length > activeReservations.length && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          Some slots are still being reserved. Please wait a moment.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          <XCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
        </div>
      )}

      <Button
        onClick={handlePayAll}
        loading={paying}
        disabled={isProfileIncomplete || !pendingInCart.length || (secondsLeft === 0 && activeReservations.length > 0)}
        className="w-full py-3"
      >
        <ShoppingCart className="w-4 h-4" />
        {isProfileIncomplete
          ? 'Complete Profile to Pay'
          : paying
          ? 'Redirecting to HitPay…'
          : !pendingInCart.length
          ? 'All slots paid ✓'
          : `Pay ${fmt(pendingTotal)} · ${pendingInCart.length} slot${pendingInCart.length > 1 ? 's' : ''}`}
      </Button>

      {isProfileIncomplete ? (
        <p className="text-amber-400/70 text-[10px] text-center">
          Verify your email and add a phone number to unlock payment.
        </p>
      ) : (
        <p className="text-dark-400 text-[10px] text-center">
          Slots auto-release when timer reaches 0:00
        </p>
      )}
    </div>
  );
}
