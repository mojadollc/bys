'use client';
import { useMemo, useState } from 'react';
import { Loader2, Maximize2, ShoppingCart, Zap } from 'lucide-react';
import type { SlotCell } from '@bys/types';
import { SlotCellButton } from './SlotCellButton';
import { SlotPickerModal } from './SlotPickerModal';

interface SlotGridProps {
  cells: SlotCell[];
  loading: boolean;
  onToggleSlot: (n: number) => void;
  onRefresh: () => void;
  cart: number[];
  ticketPrice: number;
  calcDiscount: (pendingCount: number, subtotalCents: number) => { discountCents: number; discountLabel: string };
}

/** How many sticker chips to show in the preview */
const PREVIEW_COUNT = 30;

export function SlotGrid({
  cells, loading, onToggleSlot, onRefresh, cart, ticketPrice, calcDiscount,
}: SlotGridProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const cartSet = new Set(cart);

  const counts = useMemo(() => ({
    available: cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:  cells.filter((c) => c.state === 'RESERVED').length,
    confirmed: cells.filter((c) => c.state === 'CONFIRMED').length,
  }), [cells]);

  // Preview: show cart items first, then fill with available slots
  const preview = useMemo(() => {
    if (!cells.length) return [];
    const inCart   = cells.filter((c) => cartSet.has(c.slotNumber));
    const rest     = cells.filter((c) => !cartSet.has(c.slotNumber));
    return [...inCart, ...rest].slice(0, PREVIEW_COUNT);
  }, [cells, cart]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-dark-200 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading slots…
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="w-14 h-10 rounded-xl bg-dark-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">

        {/* ── Stats row ── */}
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full bg-dark-700 text-white text-xs font-bold">
            {cells.length.toLocaleString()} total slots
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold border border-white/20">
            {counts.available.toLocaleString()} available
          </span>
          {cart.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#f97316] text-white text-xs font-bold border border-[#ea6c0a]">
              {cart.length} in your cart
            </span>
          )}
          {counts.reserved > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#fef3c7] text-[#92400e] text-xs font-semibold border border-[#fcd34d]">
              {counts.reserved} reserved
            </span>
          )}
          <span className="px-3 py-1 rounded-full bg-[#141414] text-[#555] text-xs border border-[#222]">
            {counts.confirmed.toLocaleString()} sold
          </span>
        </div>

        {/* ── Sticker chip preview ── */}
        <div className="flex flex-wrap gap-2">
          {preview.map((cell) => (
            <SlotCellButton
              key={cell.slotNumber}
              cell={cell}
              inCart={cartSet.has(cell.slotNumber)}
              onClick={onToggleSlot}
              disabled={cell.state !== 'AVAILABLE' && !cartSet.has(cell.slotNumber)}
              ticketPrice={ticketPrice}
              mode="preview"
            />
          ))}
          {cells.length > PREVIEW_COUNT && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center rounded-xl border border-dashed border-dark-400
                         text-dark-300 text-xs font-semibold px-3 py-2 min-w-[52px]
                         hover:border-brand-500 hover:text-brand-400 transition-colors"
            >
              +{(cells.length - PREVIEW_COUNT).toLocaleString()} more
            </button>
          )}
        </div>

        {/* ── Open full picker CTA ── */}
        <button
          onClick={() => setModalOpen(true)}
          className="w-full flex items-center justify-between gap-3
                     bg-dark-800 hover:bg-dark-700 border border-dark-500 hover:border-brand-500/50
                     rounded-2xl px-5 py-4 transition-all duration-200 group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20
                            flex items-center justify-center flex-shrink-0
                            group-hover:bg-brand-500/20 transition-colors">
              <Maximize2 className="w-5 h-5 text-brand-500" />
            </div>
            <div className="text-left">
              <p className="text-white font-bold text-sm">Browse All {cells.length.toLocaleString()} Slots</p>
              <p className="text-dark-300 text-xs">
                {counts.available.toLocaleString()} available · tap to open full picker
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {cart.length > 0 && (
              <span className="flex items-center gap-1 bg-brand-500/20 text-brand-300 text-xs font-bold px-2.5 py-1 rounded-full">
                <ShoppingCart className="w-3 h-3" /> {cart.length}
              </span>
            )}
            <div className="flex items-center gap-1.5 bg-brand-500 text-white text-xs font-bold
                            px-4 py-2 rounded-xl shadow-[0_0_16px_rgba(249,115,22,0.3)]
                            group-hover:shadow-[0_0_24px_rgba(249,115,22,0.5)] transition-all">
              <Zap className="w-3.5 h-3.5" />
              Pick Slots
            </div>
          </div>
        </button>
      </div>

      {/* ── Full-screen modal ── */}
      {modalOpen && (
        <SlotPickerModal
          cells={cells}
          loading={loading}
          cart={cart}
          ticketPrice={ticketPrice}
          calcDiscount={calcDiscount}
          onToggleSlot={onToggleSlot}
          onRefresh={onRefresh}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
