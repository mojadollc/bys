'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '@/lib/auth/api';
import type { SlotCell, SlotReservation } from '@bys/types';

export const RESERVATION_TTL_MS = 300_000;
const POLL_INTERVAL_MS = 8_000;

export interface SlotGridState {
  cells: SlotCell[];
  loading: boolean;
  error: string | null;
  // multi-slot cart
  cart: number[];                        // slot numbers user has selected/reserved
  myReservations: SlotReservation[];     // active reservations for cart slots
  secondsLeft: number;                   // countdown of the earliest-expiring reservation
  isAuthenticated: boolean;
  // fee info
  feePercent: number;
  feeFixedCents: number;
  // actions
  toggleSlot:  (slotNumber: number) => Promise<void>;
  removeFromCart: (slotNumber: number) => Promise<void>;
  clearCart:   () => Promise<void>;
  confirmAll:  () => Promise<void>;
  refresh:     () => Promise<void>;
}

export function useSlotGrid(raffleId: string, isAuthenticated: boolean): SlotGridState {
  const [cells, setCells]                   = useState<SlotCell[]>([]);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [cart, setCart]                     = useState<number[]>([]);
  const [myReservations, setMyReservations] = useState<SlotReservation[]>([]);
  const [secondsLeft, setSecondsLeft]       = useState(0);
  const [feePercent, setFeePercent]         = useState(0);
  const [feeFixedCents, setFeeFixedCents]   = useState(0);

  const pollRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // ── Load fee info once ───────────────────────────────────────────────────────
  useEffect(() => {
    authApi.getOrderFees().then((f) => {
      if (mountedRef.current) {
        setFeePercent(f.feePercent);
        setFeeFixedCents(f.feeFixedCents);
      }
    }).catch(() => {});
  }, []);

  // ── Load grid ────────────────────────────────────────────────────────────────
  const loadGrid = useCallback(async () => {
    try {
      const data = isAuthenticated
        ? await authApi.getGridAuthed(raffleId)
        : await authApi.getGrid(raffleId);
      if (mountedRef.current) setCells(data);
    } catch (e: unknown) {
      if (mountedRef.current) setError(e instanceof Error ? e.message : 'Failed to load grid');
    }
  }, [raffleId, isAuthenticated]);

  const loadReservations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      // getMyReservation returns the single active reservation; we track all cart slots
      const res = await authApi.getMyReservation(raffleId);
      if (mountedRef.current) {
        if (res) {
          setMyReservations((prev) => {
            const exists = prev.find((r) => r.slotNumber === res.slotNumber);
            if (exists) return prev.map((r) => r.slotNumber === res.slotNumber ? res : r);
            return [...prev, res];
          });
        }
      }
    } catch {
      // ignore
    }
  }, [raffleId, isAuthenticated]);

  const refresh = useCallback(async () => {
    await Promise.all([loadGrid(), loadReservations()]);
  }, [loadGrid, loadReservations]);

  // ── Initial load + polling ───────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;
    setLoading(true);
    refresh().finally(() => { if (mountedRef.current) setLoading(false); });
    pollRef.current = setInterval(refresh, POLL_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [refresh]);

  // ── Countdown — track earliest expiry ───────────────────────────────────────
  useEffect(() => {
    if (countRef.current) clearInterval(countRef.current);
    const active = myReservations.filter((r) => r.state === 'RESERVED');
    if (!active.length) { setSecondsLeft(0); return; }

    const tick = () => {
      const earliest = Math.min(...active.map((r) => new Date(r.expiresAt).getTime()));
      const left = Math.max(0, Math.floor((earliest - Date.now()) / 1000));
      if (mountedRef.current) setSecondsLeft(left);
      if (left === 0) {
        if (countRef.current) clearInterval(countRef.current);
        refresh();
      }
    };
    tick();
    countRef.current = setInterval(tick, 1000);
    return () => { if (countRef.current) clearInterval(countRef.current); };
  }, [myReservations, refresh]);

  // ── Toggle slot in/out of cart ───────────────────────────────────────────────
  const toggleSlot = useCallback(async (slotNumber: number) => {
    setError(null);
    const inCart = cart.includes(slotNumber);

    if (inCart) {
      // Remove from cart + release reservation
      try {
        await authApi.releaseSlot(raffleId, slotNumber);
        setCart((c) => c.filter((s) => s !== slotNumber));
        setMyReservations((r) => r.filter((res) => res.slotNumber !== slotNumber));
        await loadGrid();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Could not release slot');
      }
    } else {
      // Add to cart — reserve the slot
      try {
        const { reservation } = await authApi.reserveSlot(raffleId, slotNumber);
        setCart((c) => [...c, slotNumber]);
        setMyReservations((prev) => {
          const exists = prev.find((r) => r.slotNumber === slotNumber);
          if (exists) return prev.map((r) => r.slotNumber === slotNumber ? reservation as SlotReservation : r);
          return [...prev, reservation as SlotReservation];
        });
        await loadGrid();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Could not reserve slot');
        throw e;
      }
    }
  }, [raffleId, cart, loadGrid]);

  const removeFromCart = useCallback(async (slotNumber: number) => {
    setError(null);
    try {
      await authApi.releaseSlot(raffleId, slotNumber);
      setCart((c) => c.filter((s) => s !== slotNumber));
      setMyReservations((r) => r.filter((res) => res.slotNumber !== slotNumber));
      await loadGrid();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not release slot');
    }
  }, [raffleId, loadGrid]);

  const clearCart = useCallback(async () => {
    setError(null);
    for (const slot of cart) {
      try { await authApi.releaseSlot(raffleId, slot); } catch { /* best effort */ }
    }
    setCart([]);
    setMyReservations([]);
    await loadGrid();
  }, [raffleId, cart, loadGrid]);

  const confirmAll = useCallback(async () => {
    setError(null);
    await loadGrid();
    await loadReservations();
  }, [loadGrid, loadReservations]);

  return {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    isAuthenticated,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  };
}
