'use client';

import { RefreshCw, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSlotGrid } from '@/hooks/useSlotGrid';
import { SlotGrid } from './SlotGrid';
import { ReservationPanel } from './ReservationPanel';
import type { RaffleMechanic } from '@bys/types';

const STANDARD_MECHANICS: RaffleMechanic[] = [
  { step: '1', title: 'Pick your slot(s)', description: 'Choose one or more available slot numbers from the grid. Each slot is unique — no two buyers share the same number.' },
  { step: '2', title: 'Complete payment', description: 'Pay securely via GCash, Maya, Visa/Mastercard, or bank transfer. Your slot is held for 10 minutes while you check out.' },
  { step: '3', title: 'Watch the live draw', description: 'The draw is streamed live on Facebook & YouTube on the announced draw date. Every paid slot is entered into the pool.' },
  { step: '4', title: 'Winner announced', description: 'One slot is drawn at random. The winner is notified immediately by SMS, email, and phone call. Prize is delivered nationwide.' },
];

const POLICY_MECHANICS: RaffleMechanic[] = [
  { step: '!', title: 'No refunds — all sales final', description: 'Ticket purchases are non-refundable once payment is confirmed. Please review your slot selection carefully before checking out.' },
  { step: '!', title: 'Cancelled raffle exception', description: 'If BYS cancels a raffle for any reason, all slot holders receive a full refund within 5–7 business days via their original payment method.' },
  { step: '!', title: 'Unclaimed prizes', description: 'Winners have 30 days from the draw date to submit their claim. Unclaimed prizes may be forfeited in accordance with BYS raffle terms.' },
];

interface SlotGridSectionProps {
  raffleId: string;
  ticketPrice: number;
  mechanics?: RaffleMechanic[];
}

export function SlotGridSection({ raffleId, ticketPrice, mechanics }: SlotGridSectionProps) {
  const { user } = useAuth();
  const isAuthenticated = !!user;

  const {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    calcDiscount,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  } = useSlotGrid(raffleId, isAuthenticated);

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 slot-grid-area">
          <SlotGrid
            cells={cells}
            loading={loading}
            onToggleSlot={toggleSlot}
            onRefresh={refresh}
            cart={cart}
            ticketPrice={ticketPrice}
            calcDiscount={calcDiscount}
          />
        </div>

        <div className="space-y-4 lg:sticky lg:top-[calc(var(--nav-height)+1rem)] lg:self-start lg:max-h-[calc(100vh-var(--nav-height)-2rem)] lg:overflow-y-auto">
          <ReservationPanel
            raffleId={raffleId}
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
    </div>
  );
}
