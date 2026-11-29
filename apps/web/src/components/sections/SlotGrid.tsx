'use client';
import { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import type { SlotCell } from '@bys/types';
import { SlotCellButton } from './SlotCellButton';

interface SlotGridProps {
  cells: SlotCell[];
  loading: boolean;
  onToggleSlot: (n: number) => void;
  cart: number[];
  ticketPrice: number;
}

const LEGEND = [
  { dot: 'bg-dark-400',              label: 'Available' },
  { dot: 'bg-brand-500 animate-pulse', label: 'In your cart' },
  { dot: 'bg-amber-400 animate-pulse', label: 'Reserved by others' },
  { dot: 'bg-emerald-500',            label: 'Sold' },
];

export function SlotGrid({ cells, loading, onToggleSlot, cart, ticketPrice }: SlotGridProps) {
  const counts = useMemo(() => ({
    available: cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:  cells.filter((c) => c.state === 'RESERVED').length,
    confirmed: cells.filter((c) => c.state === 'CONFIRMED').length,
  }), [cells]);

  const cols = cells.length <= 50 ? 10 : cells.length <= 200 ? 20 : 25;
  const cartSet = new Set(cart);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-dark-200 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading slots…
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded bg-dark-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-dark-200">
        <span className="font-semibold text-white">{cells.length} total</span>
        <span className="text-emerald-400">{counts.available} available</span>
        {cart.length > 0 && <span className="text-brand-400 font-semibold">{cart.length} in cart</span>}
        <span className="text-amber-400">{counts.reserved} reserved</span>
        <span className="text-dark-300">{counts.confirmed} sold</span>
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
            inCart={cartSet.has(cell.slotNumber)}
            onClick={onToggleSlot}
            disabled={cell.state !== 'AVAILABLE' && !cartSet.has(cell.slotNumber)}
            ticketPrice={ticketPrice}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 pt-2 border-t border-dark-600">
        {LEGEND.map(({ dot, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-xs text-dark-200">
            <span className={`w-2 h-2 rounded-full ${dot}`} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
