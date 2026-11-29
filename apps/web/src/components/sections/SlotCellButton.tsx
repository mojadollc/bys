'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

const STATE_STYLES: Record<string, string> = {
  AVAILABLE: 'bg-dark-700 border-dark-500 hover:border-brand-500 hover:bg-brand-500/10 cursor-pointer active:scale-95',
  RESERVED:  'bg-amber-500/15 border-amber-500/40 cursor-not-allowed',
  CONFIRMED: 'bg-dark-600 border-dark-400 cursor-not-allowed',
  EXPIRED:   'bg-dark-800 border-dark-600 opacity-40 cursor-not-allowed',
  MINE:      'bg-brand-500/20 border-brand-500 shadow-brand cursor-pointer ring-1 ring-brand-500/50',
};

const STATE_DOT: Record<string, string> = {
  AVAILABLE: 'bg-dark-400',
  RESERVED:  'bg-amber-400 animate-pulse',
  CONFIRMED: 'bg-emerald-500',
  EXPIRED:   'bg-dark-500',
  MINE:      'bg-brand-500 animate-pulse',
};

interface SlotCellProps {
  cell: SlotCell;
  onClick: (n: number) => void;
  onPayNow: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
}

function formatPrice(n: number) {
  return `₱${n.toLocaleString('en-PH')}`;
}

export function SlotCellButton({ cell, onClick, onPayNow, disabled, ticketPrice }: SlotCellProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isClickable = !disabled && (cell.state === 'AVAILABLE' || cell.state === 'MINE');

  // Close popup on outside click
  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  function handleClick() {
    if (!isClickable) return;
    if (cell.state === 'AVAILABLE') {
      // Reserve first, then show popup
      onClick(cell.slotNumber);
      setOpen(true);
    } else if (cell.state === 'MINE') {
      setOpen((v) => !v);
    }
  }

  const label =
    cell.state === 'AVAILABLE' ? `Slot #${cell.slotNumber} — Click to reserve` :
    cell.state === 'MINE'      ? `Slot #${cell.slotNumber} — Your reservation` :
    cell.state === 'RESERVED'  ? `Slot #${cell.slotNumber} — Reserved` :
    cell.state === 'CONFIRMED' ? `Slot #${cell.slotNumber} — Confirmed` :
                                 `Slot #${cell.slotNumber}`;

  return (
    <div ref={ref} className="relative">
      {/* ── Ticket-shaped button ── */}
      <button
        onClick={handleClick}
        disabled={disabled && cell.state !== 'MINE'}
        aria-label={label}
        className={cn(
          // ticket shape: notches on left & right via clip-path
          'w-full relative border text-xs font-bold transition-all duration-150 flex flex-col items-center justify-center gap-0.5',
          'rounded-sm',
          // aspect ratio — slightly taller than wide like a ticket stub
          'aspect-[3/4]',
          STATE_STYLES[cell.state] ?? STATE_STYLES.AVAILABLE,
        )}
        style={{
          clipPath: cell.state !== 'CONFIRMED' && cell.state !== 'RESERVED'
            ? 'polygon(0% 15%, 8% 15%, 8% 0%, 92% 0%, 92% 15%, 100% 15%, 100% 85%, 92% 85%, 92% 100%, 8% 100%, 8% 85%, 0% 85%)'
            : undefined,
        }}
      >
        {/* Slot number */}
        <span className={cn(
          'text-[9px] leading-none font-mono',
          cell.state === 'MINE'      ? 'text-brand-300' :
          cell.state === 'AVAILABLE' ? 'text-dark-200'  : 'text-dark-300',
        )}>
          {cell.slotNumber}
        </span>

        {/* State dot */}
        <span className={cn('w-1.5 h-1.5 rounded-full', STATE_DOT[cell.state])} />
      </button>

      {/* ── Floating Pay Now popup ── */}
      {open && (cell.state === 'MINE' || cell.state === 'AVAILABLE') && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-auto">
          <div className="bg-dark-800 border border-brand-500/40 rounded-xl shadow-card-hover p-3 w-44 space-y-2">
            <div className="text-center">
              <p className="text-brand-400 font-black text-base">#{cell.slotNumber}</p>
              <p className="text-dark-200 text-[10px]">Ticket slot</p>
            </div>
            <div className="flex justify-between text-xs text-dark-100 border-t border-dark-600 pt-2">
              <span>Price</span>
              <span className="text-white font-bold">{formatPrice(ticketPrice)}</span>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false); onPayNow(cell.slotNumber); }}
              className="w-full bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold py-2 rounded-lg transition-colors"
            >
              Pay Now
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setOpen(false); }}
              className="w-full text-dark-400 hover:text-dark-200 text-[10px] transition-colors"
            >
              Cancel
            </button>
          </div>
          {/* Arrow */}
          <div className="w-2.5 h-2.5 bg-dark-800 border-r border-b border-brand-500/40 rotate-45 mx-auto -mt-1.5" />
        </div>
      )}
    </div>
  );
}
