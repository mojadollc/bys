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
  if (isMine)                return { tint: 'rgba(249,115,22,0.65)', text: '#fff',     label: '✓ MINE', labelColor: '#fff'                   };
  if (isAvailable)           return { tint: 'rgba(0,0,0,0.15)',      text: '#fff',     label: 'OPEN',   labelColor: 'rgba(255,255,255,0.75)' };
  if (isReserved)            return { tint: 'rgba(0,0,0,0.65)',      text: '#fbbf24',  label: 'HELD',   labelColor: '#fbbf24'                };
  if (isPaid && isOwn)       return { tint: 'rgba(5,46,22,0.7)',     text: '#34d399',  label: 'MINE',   labelColor: '#34d399'                };
  /* sold */                 return { tint: 'rgba(0,0,0,0.78)',      text: '#6b7280',  label: 'SOLD',   labelColor: '#6b7280'                };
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
          'min-w-[56px] h-11',
          isAvailable && 'cursor-pointer hover:scale-105 active:scale-95',
          isMine      && 'cursor-pointer active:scale-95',
          (isReserved || isPaid) && 'cursor-not-allowed',
        )}
      >
        <img src={TICKET_IMG} alt="" aria-hidden className="absolute inset-0 w-full h-full object-fill" style={{ opacity: isReserved || (isPaid && !cell.isOwn) ? 0.2 : 1 }} />
        <div className="absolute inset-0 rounded" style={{ background: tint }} />
        {/* Dark backing for number legibility */}
        <span
          className="relative z-10 font-black font-mono leading-none tabular-nums text-sm"
          style={{
            color: text,
            textShadow: '0 0 6px rgba(0,0,0,1), 0 1px 4px rgba(0,0,0,1), 0 0 2px rgba(0,0,0,1)',
            WebkitTextStroke: '0.3px rgba(0,0,0,0.6)',
          }}
        >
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
        'min-h-[72px] select-none focus:outline-none transition-all duration-150',
        isAvailable && 'cursor-pointer hover:scale-[1.06] active:scale-[0.97]',
        isMine      && 'cursor-pointer active:scale-[0.97]',
        (isReserved || (isPaid && !cell.isOwn)) && 'cursor-not-allowed',
      )}
    >
      <img src={TICKET_IMG} alt="" aria-hidden className="absolute inset-0 w-full h-full object-fill" style={{ opacity: isReserved || (isPaid && !cell.isOwn) ? 0.18 : 1 }} />
      <div className="absolute inset-0" style={{ background: tint }} />

      {/* Slot number — large, bold, with strong shadow for contrast */}
      <span
        className="relative z-10 font-black font-mono leading-none tabular-nums text-base"
        style={{
          color: text,
          textShadow: '0 0 8px rgba(0,0,0,1), 0 2px 6px rgba(0,0,0,1), 0 0 2px rgba(0,0,0,1)',
          WebkitTextStroke: '0.4px rgba(0,0,0,0.5)',
          letterSpacing: '-0.02em',
        }}
      >
        {cell.slotNumber}
      </span>
      {/* State label */}
      <span
        className="relative z-10 text-[9px] font-black uppercase tracking-widest leading-none"
        style={{
          color: labelColor,
          textShadow: '0 0 6px rgba(0,0,0,1), 0 1px 3px rgba(0,0,0,1)',
        }}
      >
        {label}
      </span>
    </button>
  );
}
