'use client';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';

interface SlotCellProps {
  cell: SlotCell;
  inCart: boolean;
  onClick: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
  mode?: 'preview' | 'full';
}

// State → tint overlay color on top of the ticket image
function tintStyle(isMine: boolean, isAvailable: boolean, isReserved: boolean, isPaid: boolean, isOwn: boolean) {
  if (isMine)                return { tint: 'rgba(249,115,22,0.55)', text: '#fff',     label: '✓ cart', labelColor: 'rgba(255,255,255,0.85)' };
  if (isAvailable)           return { tint: 'rgba(0,0,0,0)',         text: '#fff',     label: 'open',   labelColor: 'rgba(255,255,255,0.6)'  };
  if (isReserved)            return { tint: 'rgba(0,0,0,0.55)',      text: '#fbbf24',  label: 'held',   labelColor: 'rgba(251,191,36,0.7)'   };
  if (isPaid && isOwn)       return { tint: 'rgba(5,46,22,0.6)',     text: '#34d399',  label: 'mine',   labelColor: 'rgba(52,211,153,0.8)'   };
  /* sold */                 return { tint: 'rgba(0,0,0,0.72)',      text: '#374151',  label: 'sold',   labelColor: '#374151'                };
}

export function SlotCellButton({
  cell, inCart, onClick, disabled, mode = 'full',
}: SlotCellProps) {
  const isPaid      = cell.state === 'CONFIRMED';
  const isAvailable = cell.state === 'AVAILABLE';
  const isMine      = (cell.state === 'MINE' || inCart) && !isPaid;
  const isReserved  = cell.state === 'RESERVED' && !isMine;
  const isClickable = !disabled && !isPaid;
  const { tint, text, label, labelColor } = tintStyle(isMine, isAvailable, isReserved, isPaid, !!cell.isOwn);

  function handleClick() {
    if (isAvailable || isMine) onClick(cell.slotNumber);
  }

  const TICKET_IMG = 'https://img.icons8.com/color/96/ticket.png';

  // ── PREVIEW mode ──────────────────────────────────────────────────────────
  if (mode === 'preview') {
    return (
      <button
        onClick={handleClick}
        disabled={!isClickable}
        aria-label={`Slot ${cell.slotNumber}`}
        className={cn(
          'relative inline-flex items-center justify-center select-none focus:outline-none transition-all duration-150',
          'min-w-[52px] h-10',
          isAvailable && 'cursor-pointer hover:scale-105 active:scale-95',
          isMine      && 'cursor-pointer active:scale-95',
          (isReserved || isPaid) && 'cursor-not-allowed',
        )}
      >
        {/* Ticket image as background */}
        <img src={TICKET_IMG} alt="" aria-hidden className="absolute inset-0 w-full h-full object-fill" style={{ opacity: isReserved || (isPaid && !cell.isOwn) ? 0.25 : 1 }} />
        {/* Tint overlay */}
        <div className="absolute inset-0 rounded" style={{ background: tint }} />
        {/* Slot number */}
        <span className="relative z-10 font-black font-mono text-xs leading-none" style={{ color: text, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
          {cell.slotNumber}
        </span>
      </button>
    );
  }

  // ── FULL mode ─────────────────────────────────────────────────────────────
  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber} — ${label}`}
      className={cn(
        'relative w-full flex flex-col items-center justify-center gap-0.5',
        'min-h-[64px] select-none focus:outline-none transition-all duration-150',
        isAvailable && 'cursor-pointer hover:scale-[1.06] active:scale-[0.97]',
        isMine      && 'cursor-pointer active:scale-[0.97]',
        (isReserved || (isPaid && !cell.isOwn)) && 'cursor-not-allowed',
      )}
    >
      {/* Ticket image fills the whole button */}
      <img src={TICKET_IMG} alt="" aria-hidden className="absolute inset-0 w-full h-full object-fill" style={{ opacity: isReserved || (isPaid && !cell.isOwn) ? 0.2 : 1 }} />
      {/* Tint overlay */}
      <div className="absolute inset-0" style={{ background: tint }} />

      {/* Slot number on top */}
      <span className="relative z-10 font-black font-mono leading-none tabular-nums text-sm"
        style={{ color: text, textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
        {cell.slotNumber}
      </span>
      {/* State label */}
      <span className="relative z-10 text-[8px] font-bold uppercase tracking-wider leading-none"
        style={{ color: labelColor, textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}>
        {label}
      </span>
    </button>
  );
}
