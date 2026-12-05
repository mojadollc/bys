'use client';
import { useMemo, useState } from 'react';
import { Loader2, Maximize2, ShoppingCart } from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';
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

  const preview = useMemo(() => {
    if (!cells.length) return [];
    const inCart = cells.filter((c) => cartSet.has(c.slotNumber));
    const rest   = cells.filter((c) => !cartSet.has(c.slotNumber));
    return [...inCart, ...rest].slice(0, PREVIEW_COUNT);
  }, [cells, cart]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-orange-500" /> Loading slots…
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="w-14 h-10 rounded-xl animate-pulse"
              style={{ background: 'rgba(255,255,255,0.05)' }} />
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
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold text-white"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            {cells.length.toLocaleString()} total
          </span>
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold text-emerald-400"
            style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)' }}
          >
            {counts.available.toLocaleString()} available
          </span>
          {cart.length > 0 && (
            <span
              className="px-3 py-1.5 rounded-full text-xs font-black text-white"
              style={{
                background: 'linear-gradient(135deg, rgba(249,115,22,0.3), rgba(234,88,12,0.2))',
                border: '1px solid rgba(249,115,22,0.4)',
                boxShadow: '0 0 10px rgba(249,115,22,0.2)',
              }}
            >
              {cart.length} in cart
            </span>
          )}
          {counts.reserved > 0 && (
            <span
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-amber-400"
              style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)' }}
            >
              {counts.reserved} reserved
            </span>
          )}
          <span
            className="px-3 py-1.5 rounded-full text-xs text-slate-600"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
          >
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
              className="inline-flex items-center justify-center rounded-xl text-xs font-semibold px-3 py-2 min-w-[52px] transition-all hover:scale-105"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px dashed rgba(255,255,255,0.15)',
                color: '#64748b',
              }}
            >
              +{(cells.length - PREVIEW_COUNT).toLocaleString()}
            </button>
          )}
        </div>

        {/* ── Open full picker CTA ── */}
        <button
          onClick={() => setModalOpen(true)}
          className="w-full flex items-center justify-between gap-3 rounded-2xl px-5 py-4 transition-all duration-200 group hover:scale-[1.01] active:scale-[0.99]"
          style={{
            background: 'linear-gradient(145deg, rgba(249,115,22,0.08), rgba(234,88,12,0.05))',
            border: '1px solid rgba(249,115,22,0.2)',
            boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.border = '1px solid rgba(249,115,22,0.4)';
            e.currentTarget.style.boxShadow = '0 4px 32px rgba(249,115,22,0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.border = '1px solid rgba(249,115,22,0.2)';
            e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)';
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all group-hover:scale-110"
              style={{
                background: 'linear-gradient(135deg, rgba(249,115,22,0.2), rgba(234,88,12,0.15))',
                border: '1px solid rgba(249,115,22,0.3)',
              }}
            >
              <Maximize2 className="w-5 h-5 text-orange-400" />
            </div>
            <div className="text-left">
              <p className="text-white font-black text-sm">Browse All {cells.length.toLocaleString()} Slots</p>
              <p className="text-slate-500 text-xs">
                <span className="text-emerald-400">{counts.available.toLocaleString()}</span> available · tap to open full picker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {cart.length > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
                className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full text-orange-300 transition-all hover:scale-110 active:scale-95"
                style={{ background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.25)' }}
                title="Open cart"
                aria-label="Open slot picker cart"
              >
                <ShoppingCart className="w-3 h-3" /> {cart.length}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
              className="flex items-center gap-1.5 text-white text-xs font-black px-4 py-2 rounded-xl transition-all group-hover:scale-105 hover:brightness-110 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                boxShadow: '0 0 20px rgba(249,115,22,0.35)',
              }}
              aria-label="Pick slots"
            >
              <TicketIcon size={14} />
              Pick Slots
            </button>
          </div>
        </button>
      </div>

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
