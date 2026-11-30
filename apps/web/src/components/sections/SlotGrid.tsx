'use client';
import { useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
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
  { dot: 'bg-dark-400',                label: 'Available' },
  { dot: 'bg-brand-500 animate-pulse', label: 'In your cart' },
  { dot: 'bg-amber-400 animate-pulse', label: 'Reserved' },
  { dot: 'bg-emerald-500',             label: 'Sold' },
];

/** Adaptive column count based on total slots */
function colCount(total: number) {
  if (total <= 50)  return 10;
  if (total <= 200) return 15;
  return 20;
}

export function SlotGrid({ cells, loading, onToggleSlot, cart, ticketPrice }: SlotGridProps) {
  const [search, setSearch] = useState('');

  const counts = useMemo(() => ({
    available: cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:  cells.filter((c) => c.state === 'RESERVED').length,
    confirmed: cells.filter((c) => c.state === 'CONFIRMED').length,
  }), [cells]);

  const cartSet = new Set(cart);

  // Filter cells by search (slot number prefix match)
  const filtered = useMemo(() => {
    if (!search.trim()) return cells;
    const q = search.trim();
    return cells.filter((c) => String(c.slotNumber).startsWith(q));
  }, [cells, search]);

  const cols = colCount(cells.length);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-dark-200 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading slots…
        </div>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: 60 }).map((_, i) => (
            <div key={i} className="aspect-square rounded bg-dark-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* ── Stats row ── */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span className="font-bold text-white">{cells.length.toLocaleString()} slots</span>
        <span className="text-emerald-400">{counts.available.toLocaleString()} free</span>
        {cart.length > 0 && (
          <span className="text-brand-400 font-bold">{cart.length} in cart</span>
        )}
        <span className="text-amber-400">{counts.reserved} reserved</span>
        <span className="text-dark-300">{counts.confirmed.toLocaleString()} sold</span>
      </div>

      {/* ── Search bar — find a specific slot number ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-dark-300 pointer-events-none" />
        <input
          type="number"
          inputMode="numeric"
          placeholder="Find slot number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-dark-700 border border-dark-500 text-white text-sm placeholder-dark-300
                     focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 transition-colors"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ── Search result hint ── */}
      {search && (
        <p className="text-xs text-dark-300">
          {filtered.length === 0
            ? 'No slots match — try a different number'
            : `${filtered.length} slot${filtered.length > 1 ? 's' : ''} match "${search}"`}
        </p>
      )}

      {/* ── Grid ── */}
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Raffle slot grid"
      >
        {filtered.map((cell) => (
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

      {/* ── Legend ── */}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-dark-600">
        {LEGEND.map(({ dot, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-xs text-dark-300">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
