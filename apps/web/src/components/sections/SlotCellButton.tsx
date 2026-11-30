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

// Ticket notch clip-path
const TICKET_CLIP =
  'polygon(0% 18%, 8% 18%, 8% 0%, 92% 0%, 92% 18%, 100% 18%, 100% 82%, 92% 82%, 92% 100%, 8% 100%, 8% 82%, 0% 82%)';

export function SlotCellButton({ cell, inCart, onClick, disabled, ticketPrice }: SlotCellProps) {
  const isPaid      = cell.state === 'CONFIRMED';
  const isAvailable = cell.state === 'AVAILABLE';
  const isMine      = (cell.state === 'MINE' || inCart) && !isPaid;
  const isReserved  = cell.state === 'RESERVED' && !isMine;
  const isClickable = !disabled && !isPaid;

  function handleClick() {
    if (isAvailable || isMine) onClick(cell.slotNumber);
  }

  // Pad slot number: 1 → "001", 12 → "012", 100 → "100"
  const label = String(cell.slotNumber).padStart(3, '0');

  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber}${isMine ? ' — in cart' : isAvailable ? ' — available' : isPaid ? ' — sold' : ' — reserved'}`}
      style={{ clipPath: (isAvailable || isMine) ? TICKET_CLIP : undefined }}
      className={cn(
        // Base — square, min 44 px touch target
        'relative w-full aspect-square flex flex-col items-center justify-center',
        'border rounded-sm transition-all duration-150 select-none',
        'text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',

        // State colours
        isAvailable && [
          'bg-dark-700 border-dark-500',
          'hover:border-brand-500 hover:bg-brand-500/10',
          'active:scale-95 cursor-pointer',
        ],
        isMine && [
          'bg-brand-500/20 border-brand-500 ring-1 ring-brand-500/50',
          'active:scale-95 cursor-pointer',
        ],
        isReserved && 'bg-amber-500/10 border-amber-500/30 cursor-not-allowed opacity-70',
        isPaid && cell.isOwn && 'bg-brand-500/10 border-brand-500/20 cursor-not-allowed',
        isPaid && !cell.isOwn && 'bg-emerald-500/10 border-emerald-500/20 cursor-not-allowed opacity-60',
      )}
    >
      {/* Slot number — the most important thing to read */}
      <span className={cn(
        'font-black font-mono leading-none',
        // Responsive: tiny on desktop grid, readable on mobile
        'text-[8px] sm:text-[9px]',
        isMine      ? 'text-brand-300' :
        isAvailable ? 'text-white/80'  :
        isReserved  ? 'text-amber-400/70' :
        isPaid && cell.isOwn ? 'text-brand-400' :
                     'text-emerald-400/60',
      )}>
        {label}
      </span>

      {/* State dot */}
      <span className={cn(
        'w-1 h-1 rounded-full mt-0.5',
        isMine      ? 'bg-brand-500 animate-pulse' :
        isAvailable ? 'bg-dark-400' :
        isReserved  ? 'bg-amber-400 animate-pulse' :
        isPaid && cell.isOwn ? 'bg-brand-400' :
                     'bg-emerald-500',
      )} />
    </button>
  );
}
