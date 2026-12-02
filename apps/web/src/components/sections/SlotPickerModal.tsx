'use client';
import { useMemo, useState, useEffect } from 'react';
import { X, Search, ShoppingCart, RefreshCw, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';
import { SlotCellButton } from './SlotCellButton';

interface SlotPickerModalProps {
  cells: SlotCell[];
  loading: boolean;
  cart: number[];
  ticketPrice: number;
  calcDiscount: (pendingCount: number, subtotalCents: number) => { discountCents: number; discountLabel: string };
  onToggleSlot: (n: number) => void;
  onRefresh: () => void;
  onClose: () => void;
}

const LEGEND = [
  { bg: 'bg-white',        border: 'border border-[#ddd]',        text: 'text-[#111]', label: 'Available',  desc: 'Tap to grab it' },
  { bg: 'bg-[#f97316]',   border: 'border border-[#ea6c0a]',     text: 'text-white',  label: 'Your Cart',  desc: 'Selected by you' },
  { bg: 'bg-[#fef3c7]',   border: 'border border-[#fcd34d]',     text: 'text-[#92400e]', label: 'Reserved', desc: 'Held by someone' },
  { bg: 'bg-[#141414]',   border: 'border border-[#222]',        text: 'text-[#444]', label: 'Sold',       desc: 'No longer available' },
];

/** Auto-fill column width — comfortable on every screen */
function gridCols(total: number) {
  if (total <= 50)  return 'repeat(auto-fill, minmax(72px, 1fr))';
  if (total <= 200) return 'repeat(auto-fill, minmax(64px, 1fr))';
  if (total <= 500) return 'repeat(auto-fill, minmax(56px, 1fr))';
  return 'repeat(auto-fill, minmax(52px, 1fr))';
}

export function SlotPickerModal({
  cells, loading, cart, ticketPrice, calcDiscount, onToggleSlot, onRefresh, onClose,
}: SlotPickerModalProps) {
  const [search, setSearch] = useState('');
  const cartSet = new Set(cart);

  // Lock body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const counts = useMemo(() => ({
    available: cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:  cells.filter((c) => c.state === 'RESERVED').length,
    confirmed: cells.filter((c) => c.state === 'CONFIRMED').length,
  }), [cells]);

  const filtered = useMemo(() => {
    if (!search.trim()) return cells;
    return cells.filter((c) => String(c.slotNumber).startsWith(search.trim()));
  }, [cells, search]);

  return (
    // Full-screen overlay
    <div className="fixed inset-0 z-[9990] flex flex-col bg-dark-900"
         style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>

      {/* ── Header ── */}
      <div className="flex-shrink-0 bg-dark-800 border-b border-dark-500 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-3">

          {/* Close */}
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-dark-700 border border-dark-500 flex items-center justify-center
                       text-dark-200 hover:text-white hover:border-dark-400 transition-colors flex-shrink-0"
            aria-label="Close slot picker"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title + stats */}
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-base leading-tight">Choose Your Slots</p>
            <p className="text-dark-300 text-xs">
              {counts.available.toLocaleString()} available · ₱{Number(ticketPrice).toLocaleString('en-PH')} each
            </p>
          </div>

          {/* Cart badge */}
          {cart.length > 0 && (
            <div className="flex items-center gap-1.5 bg-brand-500/15 border border-brand-500/30 rounded-xl px-3 py-1.5 flex-shrink-0">
              <ShoppingCart className="w-4 h-4 text-brand-400" />
              <span className="text-brand-300 font-black text-sm">{cart.length}</span>
            </div>
          )}

          {/* Refresh */}
          <button
            onClick={onRefresh}
            className="w-9 h-9 rounded-xl bg-dark-700 border border-dark-500 flex items-center justify-center
                       text-dark-300 hover:text-white transition-colors flex-shrink-0"
            aria-label="Refresh grid"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="max-w-5xl mx-auto mt-3 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300 pointer-events-none" />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Search slot number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-dark-700 border border-dark-500 text-white
                       text-sm placeholder-dark-300 focus:outline-none focus:border-brand-500
                       focus:ring-1 focus:ring-brand-500/40 transition-colors"
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Legend */}
        <div className="max-w-5xl mx-auto mt-3 flex flex-wrap gap-2">
          {LEGEND.map(({ bg, border, text, label, desc }) => (
            <div key={label} className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold',
              bg, border, text,
            )}>
              {label}
              <span className="opacity-60 font-normal hidden sm:inline">— {desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Grid (scrollable) ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-5xl mx-auto px-4 py-4">

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-dark-200">
              <Loader2 className="w-5 h-5 animate-spin text-brand-500" /> Loading slots…
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-dark-300 py-16">No slots match "{search}"</p>
          ) : (
            <div
              className="grid gap-2 slot-grid-area"
              style={{ gridTemplateColumns: gridCols(cells.length) }}
              role="grid"
              aria-label="Slot picker grid"
            >
              {filtered.map((cell) => (
                <SlotCellButton
                  key={cell.slotNumber}
                  cell={cell}
                  inCart={cartSet.has(cell.slotNumber)}
                  onClick={onToggleSlot}
                  disabled={cell.state !== 'AVAILABLE' && !cartSet.has(cell.slotNumber)}
                  ticketPrice={ticketPrice}
                  mode="full"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Footer — cart summary + done ── */}
      <div className="flex-shrink-0 bg-dark-800 border-t border-dark-500 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="flex-1">
            {cart.length > 0 ? (
              <>
                <p className="text-white font-bold text-sm">
                  {cart.length} slot{cart.length !== 1 ? 's' : ''} selected
                </p>
                {(() => {
                  const sub = Math.round(Number(ticketPrice) * 100 * cart.length);
                  const { discountCents, discountLabel } = calcDiscount(cart.length, sub);
                  return discountCents > 0 ? (
                    <>
                      <p className="text-dark-400 text-xs line-through">₱{(sub / 100).toLocaleString('en-PH')}</p>
                      <p className="text-emerald-400 text-xs font-semibold">
                        ₱{((sub - discountCents) / 100).toLocaleString('en-PH')} · {discountLabel || 'discount applied'}
                      </p>
                    </>
                  ) : (
                    <p className="text-brand-400 text-xs font-semibold">
                      ₱{(sub / 100).toLocaleString('en-PH')} subtotal
                    </p>
                  );
                })()}
              </>
            ) : (
              <p className="text-dark-300 text-sm">Tap any slot to add it to your cart</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm
                       bg-gradient-to-r from-brand-600 to-brand-500 text-white
                       shadow-[0_4px_16px_rgba(249,115,22,0.35)] active:scale-[0.98] transition-all"
          >
            {cart.length > 0 ? `Done — ${cart.length} slot${cart.length !== 1 ? 's' : ''}` : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
