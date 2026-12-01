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
  { color: 'bg-dark-500 border border-dark-400',   label: 'Available' },
  { color: 'bg-brand-500',                          label: 'Your cart' },
  { color: 'bg-amber-500/40 border border-amber-500/30', label: 'Reserved' },
  { color: 'bg-dark-800 border border-dark-600',   label: 'Sold' },
];

/**
 * Column counts — mobile-first.
 * On a 390px phone with 16px padding each side = 358px usable.
 * 5 cols → each cell ≈ 68px  (very readable, good for ≤50 slots)
 * 7 cols → each cell ≈ 48px  (readable, good for ≤200 slots)
 * 10 cols → each cell ≈ 33px (acceptable for large raffles)
 *
 * CSS grid-template-columns uses a responsive string so desktop gets more cols.
 */
function gridStyle(total: number): string {
  if (total <= 50)  return 'repeat(auto-fill, minmax(60px, 1fr))';
  if (total <= 200) return 'repeat(auto-fill, minmax(48px, 1fr))';
  return 'repeat(auto-fill, minmax(40px, 1fr))';
}

export function SlotGrid({ cells, loading, onToggleSlot, cart, ticketPrice }: SlotGridProps) {
  const [search, setSearch] = useState('');

  const counts = useMemo(() => ({
    available: cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:  cells.filter((c) => c.state === 'RESERVED').length,
    confirmed: cells.filter((c) => c.state === 'CONFIRMED').length,
  }), [cells]);

  const cartSet = new Set(cart);

  const filtered = useMemo(() => {
    if (!search.trim()) return cells;
    return cells.filter((c) => String(c.slotNumber).startsWith(search.trim()));
  }, [cells, search]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-dark-200 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading slots…
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: gridStyle(50) }}>
          {Array.from({ length: 30 }).map((_, i) => (
            <div key={i} className="aspect-square min-h-[44px] rounded-lg bg-dark-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">

      {/* ── Stats chips ── */}
      <div className="flex flex-wrap gap-2">
        <span className="px-2.5 py-1 rounded-full bg-dark-700 text-white text-xs font-bold">
          {cells.length.toLocaleString()} total
        </span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold">
          {counts.available.toLocaleString()} free
        </span>
        {cart.length > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold">
            {cart.length} in cart
          </span>
        )}
        {counts.reserved > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 text-xs font-semibold">
            {counts.reserved} reserved
          </span>
        )}
        <span className="px-2.5 py-1 rounded-full bg-dark-700 text-dark-300 text-xs">
          {counts.confirmed.toLocaleString()} sold
        </span>
      </div>

      {/* ── Search ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300 pointer-events-none" />
        <input
          type="number"
          inputMode="numeric"
          placeholder="Jump to slot number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-10 py-3 rounded-xl bg-dark-700 border border-dark-500 text-white
                     text-base placeholder-dark-300 focus:outline-none focus:border-brand-500
                     focus:ring-1 focus:ring-brand-500/40 transition-colors"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {search && (
        <p className="text-xs text-dark-300 px-1">
          {filtered.length === 0
            ? '⚠️ No slots match — try a different number'
            : `${filtered.length} slot${filtered.length !== 1 ? 's' : ''} found`}
        </p>
      )}

      {/* ── Grid — auto-fill so cells are always big enough to read ── */}
      <div
        className="grid gap-1.5 slot-grid-area"
        style={{ gridTemplateColumns: gridStyle(cells.length) }}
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
      <div className="flex flex-wrap gap-x-4 gap-y-2 pt-3 border-t border-dark-600">
        {LEGEND.map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2 text-xs text-dark-300">
            <span className={`w-4 h-4 rounded flex-shrink-0 ${color}`} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
