'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

const STATE_STYLES: Record<string, string> = {
  AVAILABLE: 'bg-dark-700 border-dark-500 hover:border-brand-500 hover:bg-brand-500/10 cursor-pointer active:scale-95',
  RESERVED:  'bg-amber-500/15 border-amber-500/40 cursor-not-allowed',
  CONFIRMED: 'bg-emerald-500/20 border-emerald-500/40 cursor-not-allowed',
  EXPIRED:   'bg-dark-800 border-dark-600 opacity-40 cursor-not-allowed',
  MINE:      'bg-brand-500/25 border-brand-500 cursor-pointer ring-1 ring-brand-500/60',
};

const STATE_DOT: Record<string, string> = {
  AVAILABLE: 'bg-dark-400',
  RESERVED:  'bg-amber-400 animate-pulse',
  CONFIRMED: 'bg-emerald-500',
  EXPIRED:   'bg-dark-500',
  MINE:      'bg-brand-500 animate-pulse',
};

// Ticket clip-path: notches cut into top & bottom edges
const TICKET_CLIP = 'polygon(0% 20%, 7% 20%, 7% 0%, 93% 0%, 93% 20%, 100% 20%, 100% 80%, 93% 80%, 93% 100%, 7% 100%, 7% 80%, 0% 80%)';

interface SlotCellProps {
  cell: SlotCell;
  inCart: boolean;
  onClick: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
}

function formatPrice(n: number) {
  return `₱${n.toLocaleString('en-PH')}`;
}

export function SlotCellButton({ cell, inCart, onClick, disabled, ticketPrice }: SlotCellProps) {
  const [hover, setHover] = useState(false);

  // CONFIRMED slots (including own paid ones) are never clickable
  const isPaid      = cell.state === 'CONFIRMED';
  const isAvailable = cell.state === 'AVAILABLE';
  const isMine      = (cell.state === 'MINE' || inCart) && !isPaid;
  const isClickable = !disabled && !isPaid;

  function handleClick() {
    if (isAvailable || isMine) onClick(cell.slotNumber);
  }

  const tooltipText =
    isAvailable ? `#${cell.slotNumber} — Click to add` :
    isMine      ? `#${cell.slotNumber} — Click to remove` :
    cell.state === 'RESERVED'  ? `#${cell.slotNumber} — Reserved` :
    cell.state === 'CONFIRMED' ? `#${cell.slotNumber} — ${cell.isOwn ? 'Yours ✓' : 'Sold'}` :
                                 `#${cell.slotNumber}`;

  return (
    <div
      className="relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        onClick={handleClick}
        disabled={!isClickable}
        aria-label={tooltipText}
        style={{ clipPath: (isAvailable || isMine) ? TICKET_CLIP : undefined }}
        className={cn(
          'w-full aspect-[3/4] border text-xs font-bold transition-all duration-150 flex flex-col items-center justify-center gap-0.5',
          isMine
            ? STATE_STYLES.MINE
            : isPaid && cell.isOwn
            ? 'bg-brand-500/10 border-brand-500/30 cursor-not-allowed'
            : (STATE_STYLES[cell.state] ?? STATE_STYLES.AVAILABLE),
          inCart && !isPaid && 'ring-2 ring-brand-400',
        )}
      >
        <span className={cn(
          'text-[9px] leading-none font-mono',
          isMine ? 'text-brand-300' : isAvailable ? 'text-dark-200' : 'text-dark-400',
        )}>
          {cell.slotNumber}
        </span>
        <span className={cn(
          'w-1.5 h-1.5 rounded-full',
          isMine ? STATE_DOT.MINE
            : isPaid && cell.isOwn ? 'bg-brand-400'
            : STATE_DOT[cell.state]
        )} />
      </button>

      {/* Hover tooltip — rendered above, pointer-events-none so clicks pass through to button */}
      {hover && (isAvailable || isMine) && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 pointer-events-none select-none">
          <div className="bg-dark-900/95 border border-dark-500 rounded-lg px-2.5 py-1.5 whitespace-nowrap shadow-xl">
            <p className="text-white text-[10px] font-bold">#{cell.slotNumber}</p>
            <p className="text-dark-200 text-[9px]">{formatPrice(ticketPrice)}</p>
            <p className={cn('text-[9px] font-semibold mt-0.5', isMine ? 'text-red-400' : 'text-brand-400')}>
              {isMine ? '✕ Remove from cart' : '+ Add to cart'}
            </p>
          </div>
          <div className="w-2 h-2 bg-dark-900/95 border-r border-b border-dark-500 rotate-45 mx-auto -mt-1" />
        </div>
      )}
    </div>
  );
}
