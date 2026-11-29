'use client';
import { useMemo } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type { SlotCell } from '@bys/types';
import { SlotCellButton } from './SlotCellButton';

interface SlotGridProps {
  cells: SlotCell[];
  loading: boolean;
  onSelectSlot: (n: number) => void;
  onPayNow: (n: number) => void;
  disabled: boolean;
  mySlotNumber?: number;
  ticketPrice: number;
}

const LEGEND = [
  { state: 'AVAILABLE', dot: 'bg-dark-400',              label: 'Available' },
  { state: 'RESERVED',  dot: 'bg-amber-400 animate-pulse', label: 'Reserved (5 min hold)' },
  { state: 'CONFIRMED', dot: 'bg-emerald-500',            label: 'Confirmed' },
  { state: 'MINE',      dot: 'bg-brand-500 animate-pulse', label: 'Your slot' },
];

export function SlotGrid({ cells, loading, onSelectSlot, onPayNow, disabled, mySlotNumber, ticketPrice }: SlotGridProps) {
  // Compute summary counts
  const counts = useMemo(() => ({
    available:  cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:   cells.filter((c) => c.state === 'RESERVED').length,
    confirmed:  cells.filter((c) => c.state === 'CONFIRMED').length,
    mine:       cells.filter((c) => c.state === 'MINE').length,
  }), [cells]);

  // Determine responsive column count based on total slots
  const cols = cells.length <= 50 ? 10 : cells.length <= 200 ? 20 : 25;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-dark-200 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
          Loading slot grid…
        </div>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-dark-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-dark-200">
        <span className="font-semibold text-white">{cells.length} total slots</span>
        <span className="text-emerald-400">{counts.available} available</span>
        <span className="text-amber-400">{counts.reserved} reserved</span>
        <span className="text-dark-300">{counts.confirmed} confirmed</span>
      </div>

      {/* Grid */}
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Raffle slot grid"
      >
        {cells.map((cell) => (
          <SlotCellButton
            key={cell.slotNumber}
            cell={cell}
            onClick={onSelectSlot}
            onPayNow={onPayNow}
            disabled={disabled && cell.state !== 'MINE'}
            ticketPrice={ticketPrice}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 pt-2 border-t border-dark-600">
        {LEGEND.map(({ state, dot, label }) => (
          <div key={state} className="flex items-center gap-1.5 text-xs text-dark-200">
            <span className={`w-2 h-2 rounded-full ${dot}`} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
