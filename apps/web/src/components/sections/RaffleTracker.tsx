'use client';
import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useVisitorTracking } from '@/hooks/useVisitorTracking';
import { LeadCaptureModal } from '@/components/ui/LeadCaptureModal';
import { ExitIntentModal } from '@/components/ui/ExitIntentModal';
import { useAuth } from '@/context/AuthContext';

interface Props {
  raffleId: string;
  raffleTitle: string;
  ticketPrice: number;
  raffleImage?: string;
  selectedSlots?: number[];
}

export function RaffleTracker({ raffleId, raffleTitle, ticketPrice, raffleImage, selectedSlots = [] }: Props) {
  const { user } = useAuth();
  const { track } = useVisitorTracking(user?.id);
  const [showLead, setShowLead] = useState(false);

  useEffect(() => {
    track('RAFFLE_VIEW', { raffleId, raffleTitle });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raffleId]);

  return (
    <>
      <button
        onClick={() => setShowLead(true)}
        className="flex items-center gap-2 text-xs text-gray-400 hover:text-indigo-300 transition-colors"
        title="Get notified about this raffle"
      >
        <Bell className="w-3.5 h-3.5" />
        Get updates
      </button>

      {/* Manual lead capture (Get updates button) */}
      {showLead && (
        <LeadCaptureModal
          raffleId={raffleId}
          raffleTitle={raffleTitle}
          slotNumbers={selectedSlots}
          userId={user?.id}
          onClose={() => setShowLead(false)}
          mode="notify"
        />
      )}

      {/* Exit-intent popup — fires automatically when user tries to leave */}
      <ExitIntentModal
        raffleId={raffleId}
        raffleTitle={raffleTitle}
        ticketPrice={ticketPrice}
        raffleImage={raffleImage}
        userId={user?.id}
        selectedSlots={selectedSlots}
      />
    </>
  );
}
