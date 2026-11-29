'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

// ─── Visual config per state ──────────────────────────────────────────────────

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
  disabled: boolean;
}

export function SlotCellButton({ cell, onClick, disabled }: SlotCellProps) {
  const [showTip, setShowTip] = useState(false);

  const isClickable = !disabled && (cell.state === 'AVAILABLE' || cell.state === 'MINE');

  function handleClick() {
    if (isClickable) onClick(cell.slotNumber);
  }

  // Tooltip text — privacy-safe
  function tooltipText(): string {
    switch (cell.state) {
      case 'AVAILABLE': return `Slot #${cell.slotNumber} — Click to reserve`;
      case 'MINE':      return `Slot #${cell.slotNumber} — Your reservation`;
      case 'RESERVED':  return `Slot #${cell.slotNumber} — Reserved by ${cell.buyerInitial ?? '?'}•••`;
      case 'CONFIRMED': return `Slot #${cell.slotNumber} — Confirmed by ${cell.buyerInitial ?? '?'}•••`;
      case 'EXPIRED':   return `Slot #${cell.slotNumber} — Expired`;
      default:          return `Slot #${cell.slotNumber}`;
    }
  }

  return (
    <div className="relative" onMouseEnter={() => setShowTip(true)} onMouseLeave={() => setShowTip(false)}>
      <button
        onClick={handleClick}
        disabled={disabled && cell.state !== 'MINE'}
        aria-label={tooltipText()}
        className={cn(
          'w-full aspect-square rounded-lg border text-xs font-bold transition-all duration-150 flex flex-col items-center justify-center gap-0.5',
          STATE_STYLES[cell.state] ?? STATE_STYLES.AVAILABLE,
        )}
      >
        {/* Slot number */}
        <span className={cn(
          'text-[10px] leading-none font-mono',
          cell.state === 'MINE' ? 'text-brand-300' :
          cell.state === 'AVAILABLE' ? 'text-dark-200' : 'text-dark-300',
        )}>
          {cell.slotNumber}
        </span>

        {/* State dot */}
        <span className={cn('w-1.5 h-1.5 rounded-full', STATE_DOT[cell.state])} />

        {/* Buyer initial — only for non-available, non-own */}
        {cell.buyerInitial && cell.state !== 'MINE' && (
          <span className="text-[9px] text-dark-300 leading-none">{cell.buyerInitial}•</span>
        )}
      </button>

      {/* Tooltip */}
      {showTip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 pointer-events-none">
          <div className="bg-dark-600 border border-dark-400 text-white text-xs rounded-lg px-2.5 py-1.5 whitespace-nowrap shadow-card-hover">
            {tooltipText()}
          </div>
          <div className="w-2 h-2 bg-dark-600 border-r border-b border-dark-400 rotate-45 mx-auto -mt-1" />
        </div>
      )}
    </div>
  );
}
