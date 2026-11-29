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
    cells, loading, error, myReservation, secondsLeft,
    selectSlot, confirmSlot, releaseSlot, refresh,
  } = useSlotGrid(raffleId, isAuthenticated);

  const hasActiveReservation = !!myReservation && myReservation.state === 'RESERVED';
  const hasConfirmed         = !!myReservation && myReservation.state === 'CONFIRMED';

  async function handleSelectSlot(slotNumber: number) {
    // If clicking own slot, do nothing (panel handles confirm/release)
    if (myReservation?.slotNumber === slotNumber) return;
    await selectSlot(slotNumber);
  }

  return (
    <div className="space-y-6">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Choose Your Slot</h2>
          <p className="text-dark-200 text-sm mt-0.5">
            Each slot is a unique ticket number. Reserve one to hold it for 5 minutes.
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

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* Grid + panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grid — takes 2/3 */}
        <div className="lg:col-span-2">
          <SlotGrid
            cells={cells}
            loading={loading}
            onSelectSlot={handleSelectSlot}
            disabled={hasActiveReservation || hasConfirmed}
            mySlotNumber={myReservation?.slotNumber}
          />
        </div>

        {/* Reservation panel — takes 1/3 */}
        <div>
          <ReservationPanel
            reservation={myReservation}
            secondsLeft={secondsLeft}
            ticketPrice={ticketPrice}
            onConfirm={confirmSlot}
            onRelease={releaseSlot}
            isAuthenticated={isAuthenticated}
            onLoginPrompt={() => router.push(`/auth/login?from=/raffles/${raffleId}`)}
          />
        </div>
      </div>
    </div>
  );
}
