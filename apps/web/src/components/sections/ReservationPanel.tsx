'use client';
import { useEffect, useState } from 'react';
import { Clock, CheckCircle2, XCircle, Ticket, Lock, AlertTriangle, ShoppingBag } from 'lucide-react';
import type { SlotReservation } from '@bys/types';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { authApi } from '@/lib/auth/api';

interface ReservationPanelProps {
  reservation: SlotReservation | null;
  secondsLeft: number;
  ticketPrice: number;
  onConfirm: () => Promise<void>;
  onRelease: () => Promise<void>;
  isAuthenticated: boolean;
  onLoginPrompt: () => void;
  autoTriggerPay?: boolean;
  onPayTriggered?: () => void;
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function urgencyColor(s: number): string {
  if (s > 180) return 'text-emerald-400';
  if (s > 60)  return 'text-amber-400';
  return 'text-red-400';
}

function formatPrice(amount: number) {
  return `₱${amount.toLocaleString('en-PH')}`;
}

export function ReservationPanel({
  reservation, secondsLeft, ticketPrice,
  onConfirm, onRelease, isAuthenticated, onLoginPrompt,
  autoTriggerPay, onPayTriggered,
}: ReservationPanelProps) {
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [releaseLoading, setReleaseLoading] = useState(false);
  const [actionError, setActionError]       = useState('');
  const [orderId, setOrderId]               = useState<string | null>(null);

  // Auto-trigger payment when user clicks "Pay Now" from the floating popup
  useEffect(() => {
    if (autoTriggerPay && reservation?.state === 'RESERVED' && !confirmLoading) {
      handleConfirm();
      onPayTriggered?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerPay, reservation?.state]);

  async function handleConfirm() {
    if (!reservation) return;
    setActionError('');
    setConfirmLoading(true);
    try {
      const idempotencyKey = `${reservation.raffleId}-${reservation.slotNumber}-${Date.now()}`;
      const order = await authApi.createOrder(reservation.raffleId, reservation.slotNumber, idempotencyKey);
      setOrderId(order.id);
      await onConfirm();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Payment failed';
      setActionError(msg);
    } finally {
      setConfirmLoading(false);
    }
  }

  async function handleRelease() {
    setActionError('');
    setReleaseLoading(true);
    try { await onRelease(); }
    catch (e: unknown) { setActionError(e instanceof Error ? e.message : 'Failed'); }
    finally { setReleaseLoading(false); }
  }

  // ── Not authenticated ───────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-brand-500" />
          <h3 className="text-white font-bold">Reserve a Slot</h3>
        </div>
        <p className="text-dark-100 text-sm">Sign in to reserve and hold a slot for 5 minutes.</p>
        <Button onClick={onLoginPrompt} className="w-full">Sign In to Reserve</Button>
      </div>
    );
  }

  // ── No active reservation ───────────────────────────────────────────────────
  if (!reservation || reservation.state === 'EXPIRED') {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Ticket className="w-5 h-5 text-brand-500" />
          <h3 className="text-white font-bold">Choose a Slot</h3>
        </div>
        <p className="text-dark-100 text-sm">
          Click any <span className="text-white font-medium">available</span> slot — a popup will let you pay instantly.
        </p>
        <div className="bg-dark-700 border border-dark-500 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-dark-100">
            <span>Ticket price</span>
            <span className="text-white font-bold">{formatPrice(ticketPrice)}</span>
          </div>
          <div className="flex justify-between text-dark-100">
            <span>Hold duration</span>
            <span className="text-white">5 minutes</span>
          </div>
        </div>
        {reservation?.state === 'EXPIRED' && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            Your previous reservation expired. Choose a new slot.
          </div>
        )}
      </div>
    );
  }

  // ── Confirmed / Paid ────────────────────────────────────────────────────────
  if (reservation.state === 'CONFIRMED') {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          <h3 className="text-white font-bold">Payment Confirmed!</h3>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
          <p className="text-emerald-400 text-4xl font-black mb-1">#{reservation.slotNumber}</p>
          <p className="text-dark-100 text-sm">Your confirmed ticket slot</p>
        </div>
        {orderId && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-dark-700 border border-dark-500 text-xs text-dark-100">
            <ShoppingBag className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
            Order <span className="font-mono text-white ml-1">{orderId.slice(0, 8)}…</span>
          </div>
        )}
        <p className="text-dark-400 text-xs text-center">Good luck in the draw! 🎉</p>
      </div>
    );
  }

  // ── Active RESERVED ─────────────────────────────────────────────────────────
  const pct = Math.round((secondsLeft / 300) * 100);
  const isExpiring = secondsLeft <= 60;

  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ticket className="w-5 h-5 text-brand-500" />
          <h3 className="text-white font-bold">Slot Reserved</h3>
        </div>
        <span className="badge-orange">#{reservation.slotNumber}</span>
      </div>

      {/* Countdown ring */}
      <div className="flex flex-col items-center gap-2 py-2">
        <div className="relative w-24 h-24">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="40" fill="none" stroke="#2d2d2d" strokeWidth="8" />
            <circle
              cx="48" cy="48" r="40" fill="none"
              stroke={isExpiring ? '#ef4444' : '#f97316'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 40}`}
              strokeDashoffset={`${2 * Math.PI * 40 * (1 - pct / 100)}`}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Clock className={cn('w-4 h-4 mb-0.5', urgencyColor(secondsLeft))} />
            <span className={cn('text-xl font-black tabular-nums', urgencyColor(secondsLeft))}>
              {formatSeconds(secondsLeft)}
            </span>
          </div>
        </div>
        <p className={cn('text-xs font-medium', urgencyColor(secondsLeft))}>
          {isExpiring ? '⚠️ Expiring soon!' : 'Time remaining'}
        </p>
      </div>

      {/* Price summary */}
      <div className="bg-dark-700 border border-dark-500 rounded-xl p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-dark-100">Slot</span>
          <span className="text-white font-bold">#{reservation.slotNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-dark-100">Ticket price</span>
          <span className="text-white font-bold">{formatPrice(ticketPrice)}</span>
        </div>
        <div className="flex justify-between border-t border-dark-500 pt-2">
          <span className="text-dark-100">Total</span>
          <span className="text-brand-400 font-bold">{formatPrice(ticketPrice)}</span>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          <XCircle className="w-4 h-4 flex-shrink-0" /> {actionError}
        </div>
      )}

      <Button
        onClick={handleConfirm}
        loading={confirmLoading}
        disabled={secondsLeft === 0}
        className="w-full py-3"
      >
        <ShoppingBag className="w-4 h-4" />
        Pay {formatPrice(ticketPrice)} — Slot #{reservation.slotNumber}
      </Button>

      <button
        onClick={handleRelease}
        disabled={releaseLoading}
        className="w-full text-dark-300 hover:text-red-400 text-sm transition-colors flex items-center justify-center gap-1.5 py-1"
      >
        <XCircle className="w-3.5 h-3.5" />
        {releaseLoading ? 'Releasing…' : 'Release this slot'}
      </button>

      <p className="text-dark-400 text-xs text-center">
        Slot auto-releases when timer reaches 0:00
      </p>
    </div>
  );
}
