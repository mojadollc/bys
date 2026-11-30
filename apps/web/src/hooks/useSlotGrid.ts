'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '@/lib/auth/api';
import type { SlotCell, SlotReservation } from '@bys/types';

export const RESERVATION_TTL_MS = 300_000;
const POLL_INTERVAL_MS = 4_000;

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
  const cartRef = useRef<number[]>([]);
  const [myReservations, setMyReservations] = useState<SlotReservation[]>([]);
  const [secondsLeft, setSecondsLeft]       = useState(0);
  const [feePercent, setFeePercent]         = useState(0);
  const [feeFixedCents, setFeeFixedCents]   = useState(0);

  const pollRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // Keep cartRef in sync
  useEffect(() => { cartRef.current = cart; }, [cart]);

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
      const reservations = await authApi.getMyReservations(raffleId);
      if (mountedRef.current) {
        setMyReservations(reservations);
        setCart(reservations.map((r) => r.slotNumber));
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
      const now = Date.now();
      // Find slots whose reservation has expired
      const expiredSlots = active
        .filter((r) => new Date(r.expiresAt).getTime() <= now)
        .map((r) => r.slotNumber);

      if (expiredSlots.length > 0) {
        // Immediately remove expired slots from local cart & reservations
        // so the grid shows them as AVAILABLE without waiting for DB sweep
        setCart((c) => c.filter((s) => !expiredSlots.includes(s)));
        setMyReservations((prev) => prev.filter((r) => !expiredSlots.includes(r.slotNumber)));
        // Also optimistically mark those cells as AVAILABLE in the grid
        setCells((prev) => prev.map((cell) =>
          expiredSlots.includes(cell.slotNumber)
            ? { ...cell, state: 'AVAILABLE', isOwn: false, buyerInitial: null, expiresAt: null }
            : cell
        ));
      }

      const earliest = Math.min(...active.map((r) => new Date(r.expiresAt).getTime()));
      const left = Math.max(0, Math.floor((earliest - now) / 1000));
      if (mountedRef.current) setSecondsLeft(left);
      if (left === 0) {
        if (countRef.current) clearInterval(countRef.current);
        // Refresh from server after a short delay to let the DB sweep catch up
        setTimeout(() => { if (mountedRef.current) refresh(); }, 2000);
      }
    };
    tick();
    countRef.current = setInterval(tick, 1000);
    return () => { if (countRef.current) clearInterval(countRef.current); };
  }, [myReservations, refresh]);

  // ── Toggle slot in/out of cart ───────────────────────────────────────────────
  const toggleSlot = useCallback(async (slotNumber: number) => {
    setError(null);
    const inCart = cartRef.current.includes(slotNumber);

    if (inCart) {
      // Don't release CONFIRMED (paid) slots
      const cell = cells.find((c) => c.slotNumber === slotNumber);
      if (cell?.state === 'CONFIRMED') return;
      try {
        setCells((prev) => prev.map((c) =>
          c.slotNumber === slotNumber
            ? { ...c, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
            : c
        ));
        await authApi.releaseSlot(raffleId, slotNumber);
        setCart((c) => c.filter((s) => s !== slotNumber));
        setMyReservations((r) => r.filter((res) => res.slotNumber !== slotNumber));
        await loadGrid();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Could not release slot');
        await loadGrid();
      }
    } else {
      try {
        // Optimistically mark as MINE immediately so the slot appears reserved right away
        setCells((prev) => prev.map((cell) =>
          cell.slotNumber === slotNumber
            ? { ...cell, state: 'MINE', isOwn: true }
            : cell
        ));
        const { reservation } = await authApi.reserveSlot(raffleId, slotNumber);
        setCart((c) => (c.includes(slotNumber) ? c : [...c, slotNumber]));
        setMyReservations((prev) => {
          const exists = prev.find((r) => r.slotNumber === slotNumber);
          if (exists) return prev.map((r) => r.slotNumber === slotNumber ? reservation as SlotReservation : r);
          return [...prev, reservation as SlotReservation];
        });
        await loadGrid();
      } catch (e: unknown) {
        // Revert optimistic update on failure
        setCells((prev) => prev.map((cell) =>
          cell.slotNumber === slotNumber
            ? { ...cell, state: 'AVAILABLE', isOwn: false }
            : cell
        ));
        setError(e instanceof Error ? e.message : 'Could not reserve slot');
        throw e;
      }
    }
  }, [raffleId, loadGrid, cells]); = useCallback(async (slotNumber: number) => {
    setError(null);
    // Don't try to release CONFIRMED (paid) slots
    const cell = cells.find((c) => c.slotNumber === slotNumber);
    if (cell?.state === 'CONFIRMED') return;
    try {
      setCells((prev) => prev.map((c) =>
        c.slotNumber === slotNumber
          ? { ...c, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
          : c
      ));
      await authApi.releaseSlot(raffleId, slotNumber);
      setCart((c) => c.filter((s) => s !== slotNumber));
      setMyReservations((r) => r.filter((res) => res.slotNumber !== slotNumber));
      await loadGrid();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not release slot');
      await loadGrid();
    }
  }, [raffleId, loadGrid, cells]);

  const clearCart = useCallback(async () => {
    setError(null);
    const currentCart = cartRef.current;
    // Only release RESERVED slots — skip CONFIRMED (paid) ones
    const confirmedSlots = new Set(
      cells.filter((c) => c.state === 'CONFIRMED' && currentCart.includes(c.slotNumber)).map((c) => c.slotNumber)
    );
    const releasable = currentCart.filter((s) => !confirmedSlots.has(s));
    setCart(Array.from(confirmedSlots)); // keep confirmed in cart display
    setMyReservations([]);
    setCells((prev) => prev.map((cell) =>
      releasable.includes(cell.slotNumber)
        ? { ...cell, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
        : cell
    ));
    await Promise.allSettled(releasable.map((slot) => authApi.releaseSlot(raffleId, slot)));
    await loadGrid();
  }, [raffleId, loadGrid, cells]);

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
