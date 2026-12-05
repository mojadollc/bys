'use client';
import { cn } from '@/lib/utils';
import type { SlotCell } from '@bys/types';
import { TicketIcon } from '@/components/ui/TicketIcon';

interface SlotCellProps {
  cell: SlotCell;
  inCart: boolean;
  onClick: (n: number) => void;
  disabled: boolean;
  ticketPrice: number;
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

  // ── PREVIEW mode ─────────────────────────────────────────────────────────
  if (mode === 'preview') {
    return (
      <button
        onClick={handleClick}
        disabled={!isClickable}
        aria-label={`Slot ${cell.slotNumber}`}
        className={cn(
          'relative inline-flex flex-col items-center justify-center gap-0.5 font-black font-mono text-sm',
          'min-w-[52px] h-11 px-3 rounded-xl select-none focus:outline-none transition-all duration-150',
          isAvailable && 'cursor-pointer active:scale-95',
          isMine      && 'cursor-pointer active:scale-95',
          (isReserved || isPaid) && 'cursor-not-allowed',
        )}
        style={
          isMine ? {
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            color: '#fff',
            boxShadow: '0 0 14px rgba(249,115,22,0.55), inset 0 1px 0 rgba(255,255,255,0.2)',
            border: '1px solid rgba(249,115,22,0.6)',
          } : isAvailable ? {
            background: 'linear-gradient(145deg, #1e2a3a, #1a2332)',
            color: '#e2e8f0',
            border: '1px solid rgba(99,179,237,0.25)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          } : isReserved ? {
            background: 'linear-gradient(145deg, #2d1f00, #3d2a00)',
            color: '#fbbf24',
            border: '1px solid rgba(251,191,36,0.3)',
            opacity: 0.85,
          } : isPaid && cell.isOwn ? {
            background: 'linear-gradient(145deg, #052e16, #064e3b)',
            color: '#34d399',
            border: '1px solid rgba(52,211,153,0.3)',
          } : {
            background: '#0d1117',
            color: '#374151',
            border: '1px solid rgba(255,255,255,0.05)',
          }
        }
      >
        <TicketIcon size={12} className={cn(isAvailable || isMine ? 'opacity-80' : 'opacity-30')} />
        {cell.slotNumber}
      </button>
    );
  }

  // ── FULL mode ─────────────────────────────────────────────────────────────
  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber} — ${isMine ? 'in cart' : isAvailable ? 'available' : isPaid ? 'sold' : 'reserved'}`}
      className={cn(
        'relative w-full flex flex-col items-center justify-center gap-0.5',
        'min-h-[64px] py-2 rounded-2xl select-none focus:outline-none transition-all duration-150',
        isAvailable && 'cursor-pointer hover:scale-[1.04] active:scale-[0.97]',
        isMine      && 'cursor-pointer active:scale-[0.97]',
        (isReserved || (isPaid && !cell.isOwn)) && 'cursor-not-allowed',
      )}
      style={
        isMine ? {
          background: 'linear-gradient(145deg, #f97316, #ea580c)',
          border: '1.5px solid rgba(249,115,22,0.7)',
          boxShadow: '0 4px 20px rgba(249,115,22,0.45), inset 0 1px 0 rgba(255,255,255,0.2)',
        } : isAvailable ? {
          background: 'linear-gradient(145deg, #1a2535, #141e2e)',
          border: '1px solid rgba(99,179,237,0.2)',
          boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
        } : isReserved ? {
          background: 'linear-gradient(145deg, #2d1f00, #3a2800)',
          border: '1px solid rgba(251,191,36,0.25)',
          opacity: 0.8,
        } : isPaid && cell.isOwn ? {
          background: 'linear-gradient(145deg, #052e16, #064e3b)',
          border: '1px solid rgba(52,211,153,0.3)',
          boxShadow: '0 0 12px rgba(52,211,153,0.15)',
        } : {
          background: '#0d1117',
          border: '1px solid rgba(255,255,255,0.04)',
        }
      }
    >
      {/* Ticket icon */}
      <TicketIcon size={16} className={cn('relative z-10', isAvailable || isMine ? 'opacity-90' : 'opacity-25')} />

      {/* Slot number */}
      <span className={cn(
        'relative z-10 font-black font-mono leading-none tabular-nums text-sm',
        isMine            ? 'text-white' :
        isAvailable       ? 'text-slate-200' :
        isReserved        ? 'text-amber-400' :
        isPaid && cell.isOwn ? 'text-emerald-400' :
                            'text-slate-700 line-through decoration-slate-600',
      )}>
        {cell.slotNumber}
      </span>

      {/* State label */}
      <span className={cn(
        'relative z-10 text-[8px] font-bold uppercase tracking-wider leading-none',
        isMine            ? 'text-white/75' :
        isAvailable       ? 'text-slate-500' :
        isReserved        ? 'text-amber-500/80' :
        isPaid && cell.isOwn ? 'text-emerald-500' :
                            'text-slate-700',
      )}>
        {isMine ? '✓ cart' : isAvailable ? 'open' : isReserved ? 'held' : isPaid && cell.isOwn ? 'mine' : 'sold'}
      </span>
    </button>
  );
}
