'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSlotGrid } from '@/hooks/useSlotGrid';
import { SlotGrid } from './SlotGrid';
import { ReservationPanel } from './ReservationPanel';
import { GuestCheckoutModal } from '@/components/auth/GuestCheckoutModal';
import type { RaffleMechanic } from '@bys/types';

interface SlotGridSectionProps {
  raffleId: string;
  ticketPrice: number;
  mechanics?: RaffleMechanic[];
}

export function SlotGridSection({ raffleId, ticketPrice, mechanics }: SlotGridSectionProps) {
  const { user } = useAuth();
  const router   = useRouter();
  const isAuthenticated = !!user;
  const [showGuestModal, setShowGuestModal] = useState(false);

  const {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    calcDiscount,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  } = useSlotGrid(raffleId, isAuthenticated);

  async function handleToggle(slotNumber: number) {
    if (!isAuthenticated) {
      setShowGuestModal(true);
      return;
    }
    await toggleSlot(slotNumber);
  }

  function handleLoginPrompt() {
    setShowGuestModal(true);
  }

  return (
    <div className="space-y-6">
      {showGuestModal && (
        <GuestCheckoutModal
          onClose={() => setShowGuestModal(false)}
          onSuccess={() => { setShowGuestModal(false); refresh(); }}
        />
      )}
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
            onToggleSlot={handleToggle}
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
            onLoginPrompt={handleLoginPrompt}
          />

          {/* Draw Mechanics — below the cart */}
          {mechanics && mechanics.length > 0 && (
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-500" />
                <h3 className="text-white font-bold text-sm">Draw Mechanics</h3>
              </div>
              <div className="space-y-0">
                {mechanics.map((m, i, arr) => (
                  <div key={m.step} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-lg bg-brand-500/10 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-brand-500 font-black text-[10px] font-mono">{m.step}</span>
                      </div>
                      {i < arr.length - 1 && <div className="w-px flex-1 bg-dark-600 my-1" />}
                    </div>
                    <div className="pb-4">
                      <p className="text-white text-xs font-semibold">{m.title}</p>
                      <p className="text-dark-200 text-xs leading-relaxed mt-0.5">{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
