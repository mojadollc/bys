'use client';

import { RefreshCw, AlertCircle, CheckCircle2, AlertTriangle, ShoppingCart, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSlotGrid } from '@/hooks/useSlotGrid';
import { SlotGrid } from './SlotGrid';
import { ReservationPanel } from './ReservationPanel';
import { CheckoutConfirmModal } from '@/components/checkout/CheckoutConfirmModal';
import { useState, useEffect } from 'react';
import { authApi } from '@/lib/auth/api';
import { tokenStore } from '@/lib/auth/tokens';
import type { RaffleMechanic } from '@bys/types';
import { cn } from '@/lib/utils';
import { useVisitorTracking } from '@/hooks/useVisitorTracking';
import { LeadCaptureModal } from '@/components/ui/LeadCaptureModal';

const STANDARD_MECHANICS: RaffleMechanic[] = [
  { step: '1', title: 'Pick your slot(s)', description: 'Choose one or more available slot numbers from the grid. Each slot is unique — no two buyers share the same number.' },
  { step: '2', title: 'Complete payment', description: 'Pay securely via GCash, Maya, Visa/Mastercard, or bank transfer. Your slot is held for 2 minutes while you check out.' },
  { step: '3', title: 'Watch the live draw', description: 'The draw is streamed live on Facebook & YouTube on the announced draw date. Every paid slot is entered into the pool.' },
  { step: '4', title: 'Winner announced', description: 'One ticket is selected at random. The winner is contacted by the admin within 24 hours.' },
];

const POLICY_MECHANICS: RaffleMechanic[] = [
  { step: '!', title: 'No refunds — all sales final', description: 'Ticket purchases are non-refundable once payment is confirmed. Please review your slot selection carefully before checking out.' },
  { step: '!', title: 'Unclaimed prizes', description: 'Winners have 30 days from the draw date to submit their claim. Unclaimed prizes may be forfeited in accordance with MyLuckyWheels raffle terms.' },
];

interface SlotGridSectionProps {
  raffleId: string;
  raffleTitle?: string;
  ticketPrice: number;
  mechanics?: RaffleMechanic[];
}

export function SlotGridSection({ raffleId, raffleTitle, ticketPrice, mechanics }: SlotGridSectionProps) {
  const { user } = useAuth();
  const isAuthenticated = !!user;
  const [showMobileCheckout, setShowMobileCheckout] = useState(false);
  const [mobilePaying, setMobilePaying]             = useState(false);
  const [mobileError, setMobileError]               = useState('');
  const [showLeadModal, setShowLeadModal]            = useState(false);

  const { track, getVisitorId } = useVisitorTracking(user?.id);

  const {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    calcDiscount,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  } = useSlotGrid(raffleId, isAuthenticated);

  // Fire SLOT_CHECKED once when the grid finishes loading
  useEffect(() => {
    if (!loading && cells.length > 0) {
      track('SLOT_CHECKED', { raffleId, raffleTitle });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const activeReservations = myReservations.filter((r) => r.state === 'RESERVED');
  const isExpiring = secondsLeft > 0 && secondsLeft <= 60;

  // Pending (not yet paid) slots
  const reservedSlotSet = new Set(myReservations.map((r) => r.slotNumber));
  const pendingInCart = isAuthenticated ? cart.filter((s) => reservedSlotSet.has(s)) : cart;

  const pendingSubtotal = ticketPrice * 100 * pendingInCart.length;
  const { discountCents } = calcDiscount(pendingInCart.length, pendingSubtotal);
  const discountedSub = pendingSubtotal - discountCents;
  const pendingFee = pendingInCart.length > 0
    ? Math.round(discountedSub * (feePercent / 100)) + feeFixedCents
    : 0;
  const pendingTotal = discountedSub + pendingFee;

  function fmt(cents: number) {
    return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
  }
  function formatSeconds(s: number) {
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  async function handleMobilePay(name?: string, email?: string, phone?: string, idToken?: string) {
    if (!pendingInCart.length) return;
    setMobileError('');
    setMobilePaying(true);
    setShowMobileCheckout(false);

    // Track checkout start + capture lead if contact info provided
    track('CHECKOUT_STARTED', { raffleId, raffleTitle, slotNumbers: pendingInCart });
    if (name && (email || phone) && !isAuthenticated) {
      // Guest provided contact info — capture as lead
      const vid = getVisitorId();
      if (vid) {
        fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/tracking/lead`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visitorId: vid, name, email: email ?? '', phone: phone ?? '',
            raffleId, raffleTitle, slotNumbers: pendingInCart,
            consentGiven: true, source: 'checkout',
          }),
        }).catch(() => null);
      }
    }

    try {
      if (!isAuthenticated && name && phone && idToken) {
        // OTP verified — create/login as phone-verified user
        const authData = await authApi.verifyPhoneOtp(idToken, name.trim());
        tokenStore.setTokens(authData.accessToken, authData.refreshToken);
        const { failed } = await authApi.reserveMany(raffleId, pendingInCart);
        const failedSet = new Set(failed);
        const availableSlots = pendingInCart.filter((s) => !failedSet.has(s));
        const idempotencyKey = `${raffleId}-${authData.user.id}-${availableSlots.slice().sort((a, b) => a - b).join('-')}`;
        const result = await authApi.createOrder(raffleId, availableSlots, idempotencyKey);
        if (result.paymentUrl) { window.location.href = result.paymentUrl; return; }
        await confirmAll();
        return;
      }
      const idempotencyKey = `${raffleId}-${pendingInCart.slice().sort((a, b) => a - b).join('-')}`;
      const result = await authApi.createOrder(raffleId, pendingInCart, idempotencyKey);
      if (result.paymentUrl) { window.location.href = result.paymentUrl; return; }
      await confirmAll();
    } catch (e: unknown) {
      setMobileError(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setMobilePaying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Choose Your Slots</h2>
          <p className="text-dark-200 text-sm mt-0.5">
            Click slots to add them to your cart — buy multiple at once.
          </p>
        </div>
        <button
          onClick={refresh}
          className="p-2 rounded-lg text-dark-300 hover:text-white hover:bg-dark-700 transition-colors"
          title="Refresh grid"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* ── Mobile error ── */}
      {mobileError && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm lg:hidden">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {mobileError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add bottom padding on mobile so sticky bar doesn't cover last slots */}
        <div className="lg:col-span-2 slot-grid-area pb-28 lg:pb-0">
          <SlotGrid
            cells={cells}
            loading={loading}
            onToggleSlot={(slot) => {
              toggleSlot(slot);
              track('SLOT_SELECTED', { raffleId, raffleTitle, slotNumbers: [slot] });
            }}
            onRefresh={refresh}
            cart={cart}
            ticketPrice={ticketPrice}
            calcDiscount={calcDiscount}
          />
        </div>

        <div className="space-y-4 lg:sticky lg:top-[calc(var(--nav-height)+1rem)] lg:self-start lg:max-h-[calc(100vh-var(--nav-height)-2rem)] lg:overflow-y-auto">
          <ReservationPanel
            raffleId={raffleId}
            raffleTitle={raffleTitle}
            cart={cart}
            reservations={myReservations}
            secondsLeft={secondsLeft}
            ticketPrice={ticketPrice}
            feePercent={feePercent}
            feeFixedCents={feeFixedCents}
            calcDiscount={calcDiscount}
            onConfirmAll={confirmAll}
            onRemove={removeFromCart}
            onClearCart={clearCart}
            isAuthenticated={isAuthenticated}
            onLoginPrompt={() => {}}
          />

          {/* Draw Mechanics — below the cart */}
          {(() => {
            const drawSteps = (mechanics && mechanics.length > 0) ? mechanics : STANDARD_MECHANICS;
            return (
              <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.09)' }}>

                {/* Draw steps */}
                <div className="p-5 space-y-4" style={{ background: '#161616' }}>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" style={{ color: '#f97316' }} />
                    <h3 className="text-white font-bold text-sm">How This Draw Works</h3>
                  </div>
                  <div className="space-y-0">
                    {drawSteps.map((m, i, arr) => (
                      <div key={m.step} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.3)' }}>
                            <span className="font-black text-[10px] font-mono" style={{ color: '#f97316' }}>{m.step}</span>
                          </div>
                          {i < arr.length - 1 && <div className="w-px flex-1 my-1" style={{ background: 'rgba(255,255,255,0.08)' }} />}
                        </div>
                        <div className="pb-4">
                          <p className="text-white text-xs font-semibold">{m.title}</p>
                          <p className="text-white/50 text-xs leading-relaxed mt-0.5">{m.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Policy / refund rules */}
                <div className="p-5 space-y-3" style={{ background: 'rgba(239,68,68,0.04)', borderTop: '1px solid rgba(239,68,68,0.15)' }}>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <h3 className="text-red-400 font-bold text-sm">Purchase Policy</h3>
                  </div>
                  {POLICY_MECHANICS.map((m) => (
                    <div key={m.title} className="flex gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: '#f87171' }} />
                      <div>
                        <p className="text-red-300 text-xs font-semibold">{m.title}</p>
                        <p className="text-white/45 text-xs leading-relaxed mt-0.5">{m.description}</p>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            );
          })()}
        </div>
      </div>

      {/* ── Mobile sticky bottom bar (hidden on lg+) ── */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-[100] lg:hidden" style={{ background: 'rgba(15,15,26,0.97)', borderTop: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(12px)' }}>
          {/* Timer bar — only when slots are reserved */}
          {activeReservations.length > 0 && (
            <div
              className={cn(
                'flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold',
                isExpiring
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-white/5 text-white/50',
              )}
            >
              <Clock className="w-3 h-3" />
              {isExpiring ? '⚠️ Expiring soon — ' : 'Slots held for '}
              <span className={cn(
                'font-black tabular-nums',
                isExpiring ? 'text-red-400' : secondsLeft > 60 ? 'text-emerald-400' : 'text-amber-400',
              )}>
                {formatSeconds(secondsLeft)}
              </span>
              {isExpiring && <span className="text-red-400"> — checkout now!</span>}
            </div>
          )}

          {/* Cart summary + checkout button */}
          <div className="flex items-center gap-3 px-4 py-3 safe-area-bottom">
            {/* Cart badge */}
            <button
              onClick={() => setShowMobileCheckout(true)}
              className="relative flex-shrink-0"
              aria-label="View cart"
            >
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.3)' }}>
                <ShoppingCart className="w-5 h-5" style={{ color: '#f97316' }} />
              </div>
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[10px] font-black text-white flex items-center justify-center" style={{ background: '#f97316' }}>
                {cart.length}
              </span>
            </button>

            {/* Price summary */}
            <div className="flex-1 min-w-0">
              <p className="text-white/50 text-xs">{pendingInCart.length} slot{pendingInCart.length !== 1 ? 's' : ''} selected</p>
              <p className="text-white font-black text-base leading-tight">{fmt(pendingTotal)}</p>
            </div>

            {/* Checkout button */}
            <button
              onClick={() => setShowMobileCheckout(true)}
              disabled={mobilePaying || !pendingInCart.length}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-black text-sm text-white disabled:opacity-50 active:scale-[0.97] transition-all touch-manipulation"
              style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)' }}
            >
              {mobilePaying
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <>→ Checkout</>}
            </button>
          </div>
        </div>
      )}

      {/* Mobile checkout modal */}
      {showMobileCheckout && (
        <CheckoutConfirmModal
          slots={pendingInCart}
          totalCents={pendingTotal}
          defaultName={user?.name ?? ''}
          defaultEmail={user?.email ?? ''}
          defaultPhone={user?.phone ?? ''}
          raffleTitle={raffleTitle}
          isGuest={!isAuthenticated || !!user?.isGuest}
          secondsLeft={secondsLeft}
          onConfirm={handleMobilePay}
          onClose={() => {
            setShowMobileCheckout(false);
            track('CHECKOUT_ABANDONED', { raffleId, raffleTitle, slotNumbers: pendingInCart });
          }}
          loading={mobilePaying}
        />
      )}

      {showLeadModal && (
        <LeadCaptureModal
          raffleId={raffleId}
          raffleTitle={raffleTitle}
          slotNumbers={cart}
          userId={user?.id}
          onClose={() => setShowLeadModal(false)}
          mode="notify"
        />
      )}
    </div>
  );
}
