'use client';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

interface SlotCellProps {
  cell: SlotCell;
  inCart: boolean;
  onClick: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
}

export function SlotCellButton({ cell, inCart, onClick, disabled, ticketPrice }: SlotCellProps) {
  const isPaid      = cell.state === 'CONFIRMED';
  const isAvailable = cell.state === 'AVAILABLE';
  const isMine      = (cell.state === 'MINE' || inCart) && !isPaid;
  const isReserved  = cell.state === 'RESERVED' && !isMine;
  const isClickable = !disabled && !isPaid;

  function handleClick() {
    if (isAvailable || isMine) onClick(cell.slotNumber);
  }

  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber} — ${isMine ? 'in cart' : isAvailable ? 'available' : isPaid ? 'sold' : 'reserved'}`}
      className={cn(
        // ── Base: square, enforced min size so numbers are always readable ──
        'relative w-full flex items-center justify-center rounded-lg border',
        'transition-all duration-100 select-none focus:outline-none',
        // min-h ensures 44 px touch target on mobile regardless of grid width
        'min-h-[44px] aspect-square',

        // ── Available ──
        isAvailable && [
          'bg-dark-700 border-dark-500 text-white',
          'active:scale-95 active:bg-brand-500/20 cursor-pointer',
          'hover:border-brand-500 hover:bg-brand-500/10',
        ],

        // ── In my cart ──
        isMine && [
          'bg-brand-500 border-brand-600 text-white font-black',
          'shadow-[0_0_12px_rgba(249,115,22,0.5)]',
          'active:scale-95 cursor-pointer',
        ],

        // ── Reserved by someone else ──
        isReserved && 'bg-amber-500/10 border-amber-500/30 text-amber-400/60 cursor-not-allowed',

        // ── Paid / sold ──
        isPaid && !cell.isOwn && 'bg-dark-800 border-dark-600 text-dark-500 cursor-not-allowed',
        isPaid && cell.isOwn  && 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed',
      )}
    >
      <span className={cn(
        // ── Number text — MUST be readable on a phone ──
        // clamp: grows with cell size, never below 10px, never above 14px
        'font-black font-mono leading-none tabular-nums',
        'text-[clamp(10px,2.2vw,14px)]',
        isMine ? 'text-white' : '',
      )}>
        {cell.slotNumber}
      </span>
    </button>
  );
}
