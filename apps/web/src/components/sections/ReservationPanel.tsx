'use client';
import { useState } from 'react';
import {
  Clock, CheckCircle2, XCircle, ShoppingCart,
  Trash2, AlertTriangle, Info, Tag,
} from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';
import type { SlotReservation } from '@bys/types';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { authApi } from '@/lib/auth/api';
import { tokenStore } from '@/lib/auth/tokens';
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
function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

const CARD = { background: '#161616', border: '1px solid rgba(255,255,255,0.09)' };
const ROW  = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' };
const BOX  = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' };

export function ReservationPanel({
  raffleId, raffleTitle, cart, reservations, secondsLeft, ticketPrice,
  feePercent, feeFixedCents, calcDiscount,
  onConfirmAll, onRemove, onClearCart,
  isAuthenticated, onLoginPrompt,
}: CartPanelProps) {
  const { user, guestLogin } = useAuth();
  const [paying, setPaying]           = useState(false);
  const [error, setError]             = useState('');
  const [paidSlots, setPaidSlots]     = useState<number[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const subtotalCents = ticketPrice * 100 * cart.length;

  const activeReservations = reservations.filter((r) => r.state === 'RESERVED');
  const isExpiring = secondsLeft > 0 && secondsLeft <= 60;
  const reservedSlotSet = new Set(reservations.map((r) => r.slotNumber));
  const confirmedInCart = isAuthenticated ? cart.filter((s) => !reservedSlotSet.has(s)) : [];
  const pendingInCart   = isAuthenticated ? cart.filter((s) => reservedSlotSet.has(s)) : cart;

  const pendingSubtotal = ticketPrice * 100 * pendingInCart.length;
  const { discountCents, discountLabel } = calcDiscount(pendingInCart.length, pendingSubtotal);
  const discountedSub = pendingSubtotal - discountCents;
  const pendingFee    = pendingInCart.length > 0
    ? Math.round(discountedSub * (feePercent / 100)) + feeFixedCents
    : 0;
  const pendingTotal = discountedSub + pendingFee;

  async function handlePayAll(name?: string, email?: string, phone?: string) {
    if (!pendingInCart.length) return;
    setError('');
    setPaying(true);
    setShowConfirm(false);
    try {
      if (!isAuthenticated && name && phone) {
        // Phone-primary guest: use phone as identifier, email optional
        const guestEmail = email?.trim() || `guest_${phone.replace(/\D/g, '')}@noemail.bys`;
        const guestData = await authApi.guestLogin({ name: name.trim(), email: guestEmail, phone: phone.trim() });
        tokenStore.setTokens(guestData.accessToken, guestData.refreshToken);
        const { failed } = await authApi.reserveMany(raffleId, pendingInCart);
        if (failed.length === pendingInCart.length) {
          throw new Error('All selected slots were taken while you were filling in your details. Please choose new slots.');
        }
        if (failed.length > 0) {
          setError(`Slot${failed.length > 1 ? 's' : ''} #${failed.join(', #')} were taken. Proceeding with the remaining slots.`);
        }
        const failedSet = new Set(failed);
        const availableSlots = pendingInCart.filter((s) => !failedSet.has(s));
        const idempotencyKey = `${raffleId}-${guestData.user.id}-${availableSlots.slice().sort((a, b) => a - b).join('-')}`;
        const result = await authApi.createOrder(raffleId, availableSlots, idempotencyKey);
        if (result.paymentUrl) { window.location.href = result.paymentUrl; return; }
        setPaidSlots(result.orders.map((o: { slotNumber: number }) => o.slotNumber));
        await onConfirmAll();
        return;
      } else if (name && email && user && (name !== user.name || email !== user.email)) {
        await authApi.updateProfile({ name, email }).catch(() => {});
      }
      const idempotencyKey = `${raffleId}-${user!.id}-${pendingInCart.slice().sort((a, b) => a - b).join('-')}`;
      const result = await authApi.createOrder(raffleId, pendingInCart, idempotencyKey);
      if (result.paymentUrl) { window.location.href = result.paymentUrl; return; }
      setPaidSlots(result.orders.map((o: { slotNumber: number }) => o.slotNumber));
      await onConfirmAll();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  }

  // ── Payment success ───────────────────────────────────────────────────────
  if (paidSlots.length > 0) {
    return (
      <div className="rounded-2xl p-6 space-y-4" style={CARD}>
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          <h3 className="text-white font-bold text-base">Payment Confirmed!</h3>
        </div>
        <div className="rounded-xl p-4 space-y-2" style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }}>
          <p className="text-emerald-400 text-sm font-semibold mb-2">{paidSlots.length} ticket{paidSlots.length > 1 ? 's' : ''} purchased</p>
          <div className="flex flex-wrap gap-1.5">
            {paidSlots.map((s) => (
              <span key={s} className="text-emerald-300 text-xs font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)' }}>
                #{s}
              </span>
            ))}
          </div>
        </div>
        <p className="text-white/30 text-[10px] text-center">Good luck in the draw! 🎉</p>
      </div>
    );
  }

  // ── Empty cart ────────────────────────────────────────────────────────────
  if (!cart.length) {
    return (
      <div className="rounded-2xl p-6 space-y-4" style={CARD}>
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-5 h-5" style={{ color: '#f97316' }} />
          <h3 className="text-white font-bold text-base">Your Cart</h3>
        </div>
        <p className="text-white/50 text-sm">
          Click any <span className="text-white font-semibold">available</span> slot to add it to your cart.
        </p>
        <div className="rounded-xl p-4 space-y-2 text-sm" style={BOX}>
          <div className="flex justify-between text-white/50">
            <span>Ticket price</span>
            <span className="text-white font-bold">{fmt(ticketPrice * 100)}</span>
          </div>
          {feePercent > 0 && (
            <div className="flex justify-between text-white/30 text-xs">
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
    <div className="rounded-2xl p-5 space-y-4" style={CARD}>

      {/* Header — cart icon always clickable */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowConfirm(true)}
          disabled={!pendingInCart.length}
          className="flex items-center gap-2 group disabled:cursor-default"
          title={pendingInCart.length ? 'Open checkout' : 'No pending slots'}
        >
          <ShoppingCart className="w-5 h-5 transition-transform group-hover:scale-110" style={{ color: '#f97316' }} />
          <h3 className="text-white font-bold text-base group-hover:text-orange-400 transition-colors">Your Cart</h3>
          <span className="text-white text-xs font-black w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#f97316' }}>
            {cart.length}
          </span>
        </button>
        <button onClick={onClearCart} className="text-white/30 hover:text-red-400 transition-colors" title="Clear cart">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Timer — always visible when cart has items */}
      {cart.length > 0 && (
        <div
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
          style={isExpiring
            ? { background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)' }
            : secondsLeft > 60
            ? { background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }
            : secondsLeft > 0
            ? { background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)' }
            : { background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)' }
          }
        >
          <Clock
            className={cn('w-4 h-4 flex-shrink-0', isExpiring ? 'animate-pulse' : '')}
            style={{ color: isExpiring ? '#f87171' : secondsLeft > 60 ? '#34d399' : secondsLeft > 0 ? '#fbbf24' : '#f97316' }}
          />
          <div className="flex-1 min-w-0">
            {activeReservations.length > 0 ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs" style={{ color: isExpiring ? '#fca5a5' : 'rgba(255,255,255,0.6)' }}>
                  {isExpiring ? '⚠️ Expiring soon — checkout now!' : 'Slots held for'}
                </span>
                <span
                  className={cn('text-sm font-black tabular-nums tracking-tight',
                    isExpiring ? 'text-red-400' : secondsLeft > 60 ? 'text-emerald-400' : 'text-amber-400'
                  )}
                >
                  {formatSeconds(secondsLeft)}
                </span>
              </div>
            ) : (
              <span className="text-xs" style={{ color: 'rgba(249,115,22,0.8)' }}>
                Slots auto-release after <strong className="text-orange-400">2 minutes</strong> if not paid
              </span>
            )}
          </div>
        </div>
      )}

      {/* Slot list */}
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {cart.map((slot) => {
          const cell = reservations.find((r) => r.slotNumber === slot);
          const isPaid = !cell && confirmedInCart.includes(slot) && isAuthenticated;
          return (
            <div key={slot} className="flex items-center justify-between rounded-lg px-3 py-2" style={ROW}>
              <div className="flex items-center gap-2">
                <TicketIcon size={14} />
                <span className="text-white text-sm font-mono font-bold">#{slot}</span>
                {isPaid && <span className="text-emerald-400 text-[9px] font-bold uppercase tracking-wide">Paid</span>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-white/40 text-xs">{fmt(ticketPrice * 100)}</span>
                {!isPaid && (
                  <button onClick={() => onRemove(slot)} className="text-white/30 hover:text-red-400 transition-colors">
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Price breakdown */}
      <div className="rounded-xl p-4 space-y-2 text-sm" style={BOX}>
        <div className="flex justify-between text-white/50">
          <span>{cart.length} ticket{cart.length > 1 ? 's' : ''} total</span>
          <span className="text-white">{fmt(subtotalCents)}</span>
        </div>
        {confirmedInCart.length > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-emerald-400">{confirmedInCart.length} already paid</span>
            <span className="text-emerald-400">−{fmt(confirmedInCart.length * ticketPrice * 100)}</span>
          </div>
        )}
        {discountCents > 0 && (
          <div className="flex justify-between text-xs">
            <span className="flex items-center gap-1 text-emerald-400">
              <Tag className="w-3 h-3" />
              {discountLabel || 'Multi-ticket discount'}
            </span>
            <span className="text-emerald-400">−{fmt(discountCents)}</span>
          </div>
        )}
        {pendingFee > 0 && (
          <div className="flex justify-between text-xs">
            <span className="flex items-center gap-1 text-white/40">
              <Info className="w-3 h-3" />
              HitPay fee ({feePercent}% + {fmt(feeFixedCents)})
            </span>
            <span className="text-amber-400">+{fmt(pendingFee)}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 font-bold" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <span className="text-white">Due now</span>
          <span className="text-orange-400 text-base">{fmt(pendingTotal)}</span>
        </div>
      </div>

      {/* Guest hint */}
      {!isAuthenticated && cart.length > 0 && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg text-xs text-white/60" style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)' }}>
          <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-orange-400" />
          No account needed — enter your details at checkout and we'll create one for you automatically.
        </div>
      )}

      {isAuthenticated && pendingInCart.length > activeReservations.length && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg text-xs text-amber-300" style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }}>
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          Some slots are still being reserved. Please wait a moment.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg text-xs text-red-400" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <XCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
        </div>
      )}

      <Button
        onClick={() => setShowConfirm(true)}
        loading={paying}
        disabled={!pendingInCart.length || (isAuthenticated && secondsLeft === 0 && activeReservations.length > 0)}
        className="w-full py-3"
      >
        <ShoppingCart className="w-4 h-4" />
        {paying
          ? 'Redirecting to HitPay…'
          : !pendingInCart.length
          ? 'All slots paid ✓'
          : `Pay ${fmt(pendingTotal)} · ${pendingInCart.length} slot${pendingInCart.length > 1 ? 's' : ''}`}
      </Button>

      <p className="text-white/25 text-[10px] text-center">
        Slots auto-release after <strong className="text-orange-400/60">2 minutes</strong> if not paid
      </p>

      {showConfirm && (
        <CheckoutConfirmModal
          slots={pendingInCart}
          totalCents={pendingTotal}
          defaultName={user?.name ?? ''}
          defaultEmail={user?.email ?? ''}
          defaultPhone={user?.phone ?? ''}
          raffleTitle={raffleTitle}
          isGuest={!isAuthenticated || !!user?.isGuest}
          secondsLeft={secondsLeft}
          onConfirm={handlePayAll}
          onClose={() => setShowConfirm(false)}
          loading={paying}
        />
      )}
    </div>
  );
}
