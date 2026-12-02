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

/**
 * COLOR SYSTEM — intuitive at a glance:
 *
 *  AVAILABLE  → white/light grey   "clean slate, grab it"
 *  YOUR CART  → orange (brand)     "yours, selected, action taken"
 *  RESERVED   → amber/yellow       "warning — someone else has it, almost gone"
 *  SOLD       → dark grey + strike "gone, unavailable, move on"
 */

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

  // ── PREVIEW mode — compact ticket chip ───────────────────────────────────
  if (mode === 'preview') {
    return (
      <button
        onClick={handleClick}
        disabled={!isClickable}
        aria-label={`Slot ${cell.slotNumber}`}
        className={cn(
          // Ticket shape: semicircle notches cut from left & right edges
          'relative inline-flex items-center justify-center font-black font-mono text-sm',
          'min-w-[52px] h-9 px-3 select-none focus:outline-none transition-all duration-100',
          'before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2',
          'before:w-2.5 before:h-2.5 before:rounded-full before:-translate-x-1/2',
          'after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2',
          'after:w-2.5 after:h-2.5 after:rounded-full after:translate-x-1/2',

          // Available — white/light, inviting
          isAvailable && [
            'bg-white text-[#111] border border-[#ddd] rounded-lg',
            'before:bg-[#f0f0f0] after:bg-[#f0f0f0]',
            'hover:bg-[#f97316] hover:text-white hover:border-[#f97316] active:scale-95 cursor-pointer',
            'hover:before:bg-[#ea6c0a] hover:after:bg-[#ea6c0a]',
          ],

          // In cart — orange, selected
          isMine && [
            'bg-[#f97316] text-white border border-[#ea6c0a] rounded-lg',
            'before:bg-[#ea6c0a] after:bg-[#ea6c0a]',
            'shadow-[0_0_12px_rgba(249,115,22,0.5)] active:scale-95 cursor-pointer',
          ],

          // Reserved — amber warning
          isReserved && [
            'bg-[#fef3c7] text-[#92400e] border border-[#fcd34d] rounded-lg',
            'before:bg-[#fde68a] after:bg-[#fde68a]',
            'cursor-not-allowed opacity-80',
          ],

          // Sold — dark, crossed out
          isPaid && !cell.isOwn && [
            'bg-[#1a1a1a] text-[#444] border border-[#2d2d2d] rounded-lg',
            'before:bg-[#111] after:bg-[#111]',
            'cursor-not-allowed line-through decoration-[#555]',
          ],

          // My paid ticket — green confirmation
          isPaid && cell.isOwn && [
            'bg-[#052e16] text-[#4ade80] border border-[#166534] rounded-lg',
            'before:bg-[#14532d] after:bg-[#14532d]',
            'cursor-not-allowed',
          ],
        )}
      >
        {cell.slotNumber}
      </button>
    );
  }

  // ── FULL mode — ticket card inside modal ─────────────────────────────────
  return (
    <button
      onClick={handleClick}
      disabled={!isClickable}
      aria-label={`Slot ${cell.slotNumber} — ${isMine ? 'in cart' : isAvailable ? 'available' : isPaid ? 'sold' : 'reserved'}`}
      className={cn(
        // Ticket card with semicircle notches on left & right
        'relative w-full flex flex-col items-center justify-center gap-0.5',
        'min-h-[64px] py-2 select-none focus:outline-none',
        'transition-all duration-100',
        // Notch pseudo-elements — the background behind them must match the grid bg
        'before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2',
        'before:w-3 before:h-3 before:rounded-full before:-translate-x-1/2 before:z-10',
        'after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2',
        'after:w-3 after:h-3 after:rounded-full after:translate-x-1/2 after:z-10',

        // ── Available — white card, clean & inviting ──
        isAvailable && [
          'bg-white border border-[#e5e5e5] rounded-xl text-[#111]',
          'before:bg-[#0a0a0a] after:bg-[#0a0a0a]',
          'hover:bg-[#fff7ed] hover:border-[#f97316] hover:shadow-[0_0_0_2px_rgba(249,115,22,0.2)]',
          'active:scale-[0.97] cursor-pointer',
        ],

        // ── In cart — orange, bold, "yours" ──
        isMine && [
          'bg-[#f97316] border-2 border-[#ea6c0a] rounded-xl text-white',
          'before:bg-[#0a0a0a] after:bg-[#0a0a0a]',
          'shadow-[0_4px_16px_rgba(249,115,22,0.5)]',
          'active:scale-[0.97] cursor-pointer',
        ],

        // ── Reserved — amber warning, "hurry up" ──
        isReserved && [
          'bg-[#fffbeb] border border-[#fcd34d] rounded-xl text-[#78350f]',
          'before:bg-[#0a0a0a] after:bg-[#0a0a0a]',
          'cursor-not-allowed',
        ],

        // ── Sold — dark, clearly unavailable ──
        isPaid && !cell.isOwn && [
          'bg-[#141414] border border-[#222] rounded-xl text-[#3d3d3d]',
          'before:bg-[#0a0a0a] after:bg-[#0a0a0a]',
          'cursor-not-allowed',
        ],

        // ── My paid ticket — green success ──
        isPaid && cell.isOwn && [
          'bg-[#052e16] border border-[#166534] rounded-xl text-[#4ade80]',
          'before:bg-[#0a0a0a] after:bg-[#0a0a0a]',
          'cursor-not-allowed',
        ],
      )}
    >
      {/* Dashed perforation line */}
      <div className={cn(
        'absolute left-3 right-3 top-1/2 -translate-y-1/2 border-t border-dashed pointer-events-none',
        isAvailable ? 'border-[#e5e5e5]' :
        isMine      ? 'border-white/20' :
        isReserved  ? 'border-[#fcd34d]/40' :
        isPaid && cell.isOwn ? 'border-[#166534]/40' :
                     'border-[#222]',
      )} />

      {/* Slot number */}
      <span className={cn(
        'relative z-10 font-black font-mono leading-none tabular-nums text-sm',
        isMine ? 'text-white' :
        isAvailable ? 'text-[#111]' :
        isReserved  ? 'text-[#92400e]' :
        isPaid && cell.isOwn ? 'text-[#4ade80]' :
                     'text-[#3d3d3d] line-through decoration-[#444]',
      )}>
        {cell.slotNumber}
      </span>

      {/* State label — tiny text below number */}
      <span className={cn(
        'relative z-10 text-[8px] font-bold uppercase tracking-wider leading-none',
        isMine      ? 'text-white/70' :
        isAvailable ? 'text-[#999]' :
        isReserved  ? 'text-[#b45309]' :
        isPaid && cell.isOwn ? 'text-[#16a34a]' :
                     'text-[#333]',
      )}>
        {isMine ? '✓ cart' : isAvailable ? 'open' : isReserved ? 'held' : isPaid && cell.isOwn ? 'mine' : 'sold'}
      </span>
    </button>
  );
}
