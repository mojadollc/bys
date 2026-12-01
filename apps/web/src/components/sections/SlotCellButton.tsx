'use client';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

interface SlotCellProps {
  cell: SlotCell;
  inCart: boolean;
  onClick: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
  /** 'preview' = compact sticker on page, 'full' = large cell inside modal */
  mode?: 'preview' | 'full';
}

export function SlotCellButton({
  cell, inCart, onClick, disabled, ticketPrice, mode = 'full',
}: SlotCellProps) {
  const isPaid      = cell.state === 'CONFIRMED';
  const isAvailable = cell.state === 'AVAILABLE';
  const isMine      = (cell.state === 'MINE' || inCart) && !isPaid;
  const isReserved  = cell.state === 'RESERVED' && !isMine;
  const isClickable = !disabled && !isPaid;

  function handleClick() {
    if (isAvailable || isMine) onClick(cell.slotNumber);
  }

  if (mode === 'preview') {
    // ── Sticker chip — shown on the page before modal opens ──────────────────
    return (
      <button
        onClick={handleClick}
        disabled={!isClickable}
        aria-label={`Slot ${cell.slotNumber}`}
        className={cn(
          'inline-flex items-center justify-center rounded-xl border font-black font-mono',
          'text-sm px-3 py-2 min-w-[52px] transition-all duration-100 select-none',
          'focus:outline-none active:scale-95',
          isAvailable && 'bg-dark-700 border-dark-400 text-white hover:border-brand-500 hover:bg-brand-500/10 cursor-pointer',
          isMine      && 'bg-brand-500 border-brand-600 text-white shadow-[0_0_10px_rgba(249,115,22,0.4)] cursor-pointer',
          isReserved  && 'bg-amber-500/10 border-amber-500/30 text-amber-400/50 cursor-not-allowed',
          isPaid && !cell.isOwn && 'bg-dark-800 border-dark-600 text-dark-500 cursor-not-allowed line-through',
          isPaid && cell.isOwn  && 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed',
        )}
      >
        {cell.slotNumber}
      </button>
    );
  }

  // ── Full cell — inside the modal ──────────────────────────────────────────
  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber} — ${isMine ? 'in cart' : isAvailable ? 'available' : isPaid ? 'sold' : 'reserved'}`}
      className={cn(
        'relative w-full flex flex-col items-center justify-center gap-1',
        'rounded-xl border transition-all duration-100 select-none',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        // Enforce readable minimum size
        'min-h-[56px] py-2',

        isAvailable && [
          'bg-dark-700 border-dark-500 text-white',
          'hover:border-brand-500 hover:bg-brand-500/10 active:scale-95 cursor-pointer',
        ],
        isMine && [
          'bg-brand-500 border-brand-600 text-white',
          'shadow-[0_0_14px_rgba(249,115,22,0.45)] active:scale-95 cursor-pointer',
        ],
        isReserved  && 'bg-amber-500/10 border-amber-500/30 text-amber-400/60 cursor-not-allowed',
        isPaid && !cell.isOwn && 'bg-dark-800 border-dark-600 text-dark-500 cursor-not-allowed',
        isPaid && cell.isOwn  && 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed',
      )}
    >
      {/* Slot number — large and readable */}
      <span className="font-black font-mono text-sm leading-none tabular-nums">
        {cell.slotNumber}
      </span>

      {/* State indicator dot */}
      <span className={cn(
        'w-1.5 h-1.5 rounded-full',
        isMine      ? 'bg-white/80' :
        isAvailable ? 'bg-dark-400' :
        isReserved  ? 'bg-amber-400 animate-pulse' :
        isPaid && cell.isOwn ? 'bg-emerald-400' :
                     'bg-dark-600',
      )} />
    </button>
  );
}
