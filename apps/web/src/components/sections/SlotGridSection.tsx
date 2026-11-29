'use client';
import { useRouter } from 'next/navigation';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSlotGrid } from '@/hooks/useSlotGrid';
import { SlotGrid } from './SlotGrid';
import { ReservationPanel } from './ReservationPanel';

interface SlotGridSectionProps {
  raffleId: string;
  ticketPrice: number;
}

export function SlotGridSection({ raffleId, ticketPrice }: SlotGridSectionProps) {
  const { user } = useAuth();
  const router   = useRouter();
  const isAuthenticated = !!user;

  const {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  } = useSlotGrid(raffleId, isAuthenticated);

  async function handleToggle(slotNumber: number) {
    if (!isAuthenticated) {
      router.push(`/auth/login?from=/raffles/${raffleId}`);
      return;
    }
    await toggleSlot(slotNumber);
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SlotGrid
            cells={cells}
            loading={loading}
            onToggleSlot={handleToggle}
            cart={cart}
            ticketPrice={ticketPrice}
          />
        </div>

        <div>
          <ReservationPanel
            raffleId={raffleId}
            cart={cart}
            reservations={myReservations}
            secondsLeft={secondsLeft}
            ticketPrice={ticketPrice}
            feePercent={feePercent}
            feeFixedCents={feeFixedCents}
            onConfirmAll={confirmAll}
            onRemove={removeFromCart}
            onClearCart={clearCart}
            isAuthenticated={isAuthenticated}
            onLoginPrompt={() => router.push(`/auth/login?from=/raffles/${raffleId}`)}
          />
        </div>
      </div>
    </div>
  );
}
