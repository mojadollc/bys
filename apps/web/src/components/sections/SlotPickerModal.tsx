'use client';
import { useMemo, useState, useEffect } from 'react';
import { X, Search, ShoppingCart, RefreshCw, Loader2 } from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';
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
  { label: 'Available',  desc: 'Tap to grab',    style: { background: 'linear-gradient(145deg,#1a2535,#141e2e)', border: '1px solid rgba(99,179,237,0.25)', color: '#94a3b8' } },
  { label: 'Your Cart',  desc: 'Selected',        style: { background: 'linear-gradient(135deg,#f97316,#ea580c)', border: '1px solid rgba(249,115,22,0.6)', color: '#fff', boxShadow: '0 0 10px rgba(249,115,22,0.4)' } },
  { label: 'Reserved',   desc: 'Held by someone', style: { background: 'linear-gradient(145deg,#2d1f00,#3a2800)', border: '1px solid rgba(251,191,36,0.3)', color: '#fbbf24' } },
  { label: 'Sold',       desc: 'Unavailable',     style: { background: '#0d1117', border: '1px solid rgba(255,255,255,0.05)', color: '#374151' } },
];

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

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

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
    <div
      className="fixed inset-0 z-[9990] flex flex-col"
      style={{
        background: 'linear-gradient(160deg, #080d14 0%, #0d1117 50%, #080d14 100%)',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex-shrink-0 px-4 py-3"
        style={{
          background: 'rgba(13,17,23,0.95)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          boxShadow: '0 4px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          {/* Close */}
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:scale-105 active:scale-95"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8' }}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <TicketIcon size={18} />
              <p className="text-white font-black text-base leading-tight">Choose Your Lucky Slots</p>
            </div>
            <p className="text-slate-500 text-xs mt-0.5">
              <span className="text-emerald-400 font-semibold">{counts.available.toLocaleString()}</span> available
              {' · '}
              <span className="text-orange-400 font-semibold">₱{Number(ticketPrice).toLocaleString('en-PH')}</span> each
            </p>
          </div>

          {/* Cart badge */}
          {cart.length > 0 && (
            <div
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 flex-shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(249,115,22,0.2), rgba(234,88,12,0.15))',
                border: '1px solid rgba(249,115,22,0.35)',
                boxShadow: '0 0 12px rgba(249,115,22,0.15)',
              }}
            >
              <ShoppingCart className="w-4 h-4 text-orange-400" />
              <span className="text-orange-300 font-black text-sm">{cart.length}</span>
            </div>
          )}

          {/* Refresh */}
          <button
            onClick={onRefresh}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:scale-105 active:scale-95"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#64748b' }}
            aria-label="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="max-w-5xl mx-auto mt-3 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          <input
            type="number"
            inputMode="numeric"
            placeholder="Search slot number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
            onFocus={(e) => {
              e.currentTarget.style.border = '1px solid rgba(249,115,22,0.5)';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.1)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Legend */}
        <div className="max-w-5xl mx-auto mt-3 flex flex-wrap gap-2">
          {LEGEND.map(({ label, desc, style }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={style}
            >
              {label}
              <span className="opacity-50 font-normal hidden sm:inline">— {desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-5xl mx-auto px-4 py-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Loading slots…
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-slate-600 py-16">No slots match &quot;{search}&quot;</p>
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

      {/* ── Footer ── */}
      <div
        className="flex-shrink-0 px-4 py-3"
        style={{
          background: 'rgba(13,17,23,0.95)',
          backdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          boxShadow: '0 -4px 32px rgba(0,0,0,0.4)',
        }}
      >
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
                      <p className="text-slate-600 text-xs line-through">₱{(sub / 100).toLocaleString('en-PH')}</p>
                      <p className="text-emerald-400 text-xs font-semibold">
                        ₱{((sub - discountCents) / 100).toLocaleString('en-PH')} · {discountLabel || 'discount applied'}
                      </p>
                    </>
                  ) : (
                    <p className="text-orange-400 text-xs font-semibold">
                      ₱{(sub / 100).toLocaleString('en-PH')} subtotal
                    </p>
                  );
                })()}
              </>
            ) : (
              <p className="text-slate-600 text-sm">Tap any slot to add it to your cart</p>
            )}
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm text-white transition-all active:scale-[0.98] hover:scale-[1.02]"
            style={{
              background: cart.length > 0
                ? 'linear-gradient(135deg, #f97316, #ea580c)'
                : 'rgba(255,255,255,0.08)',
              border: cart.length > 0 ? 'none' : '1px solid rgba(255,255,255,0.1)',
              boxShadow: cart.length > 0 ? '0 4px 20px rgba(249,115,22,0.4)' : 'none',
              color: cart.length > 0 ? '#fff' : '#64748b',
            }}
          >
            {cart.length > 0 ? `Done — ${cart.length} slot${cart.length !== 1 ? 's' : ''}` : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
