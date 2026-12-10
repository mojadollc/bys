'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '@/lib/auth/api';
import type { DiscountRule } from '@/lib/auth/api';
import type { SlotCell, SlotReservation } from '@bys/types';
import { setCartCount } from './useCartStore';

export const RESERVATION_TTL_MS = 120_000; // 2 minutes — must match API RESERVATION_TTL_SECONDS
const POLL_INTERVAL_MS = 4_000;

export interface SlotGridState {
  cells: SlotCell[];
  loading: boolean;
  error: string | null;
  cart: number[];
  myReservations: SlotReservation[];
  secondsLeft: number;
  isAuthenticated: boolean;
  feePercent: number;
  feeFixedCents: number;
  calcDiscount: (pendingCount: number, subtotalCents: number) => { discountCents: number; discountLabel: string };
  toggleSlot:     (slotNumber: number) => Promise<void>;
  removeFromCart: (slotNumber: number) => Promise<void>;
  clearCart:      () => Promise<void>;
  confirmAll:     () => Promise<void>;
  refresh:        () => Promise<void>;
}

export function useSlotGrid(raffleId: string, isAuthenticated: boolean): SlotGridState {
  const [cells, setCells]                   = useState<SlotCell[]>([]);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [cart, setCart]                     = useState<number[]>([]);
  const cartRef                             = useRef<number[]>([]);
  const cellsRef                            = useRef<SlotCell[]>([]);
  const [myReservations, setMyReservations] = useState<SlotReservation[]>([]);
  const [secondsLeft, setSecondsLeft]       = useState(0);
  const [feePercent, setFeePercent]         = useState(0);
  const [feeFixedCents, setFeeFixedCents]   = useState(0);
  const [discountRules, setDiscountRules]   = useState<DiscountRule[]>([]);

  const pollRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // Keep refs in sync so callbacks always read current values without stale closures
  useEffect(() => { cartRef.current = cart; }, [cart]);
  useEffect(() => { cellsRef.current = cells; }, [cells]);
  // Sync cart count to global store so MobileNav can show badge
  useEffect(() => { setCartCount(cart.length); return () => setCartCount(0); }, [cart.length]);

  // ── Load fee info + discount rules once ──────────────────────────────────────
  useEffect(() => {
    authApi.getOrderFees().then((f) => {
      if (mountedRef.current) {
        setFeePercent(f.feePercent);
        setFeeFixedCents(f.feeFixedCents);
      }
    }).catch(() => {});
    authApi.getDiscounts().then((rules) => {
      if (mountedRef.current) setDiscountRules(rules.filter((r) => r.isActive));
    }).catch(() => {});
  }, []);

  // ── Load grid ─────────────────────────────────────────────────────────────────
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
      // API now only returns RESERVED (not CONFIRMED/paid) reservations
      const reservations = await authApi.getMyReservations(raffleId);
      if (mountedRef.current) {
        setMyReservations(reservations);
        // Merge: keep confirmed slots already in cart, add/replace reserved ones
        setCart((prev) => {
          const confirmedInPrev = prev.filter((s) =>
            cellsRef.current.find((c) => c.slotNumber === s && c.state === 'CONFIRMED')
          );
          const reservedSlots = reservations.map((r) => r.slotNumber);
          return [...new Set([...confirmedInPrev, ...reservedSlots])];
        });
      }
    } catch {
      // ignore
    }
  }, [raffleId, isAuthenticated]);

  const refresh = useCallback(async () => {
    await Promise.all([loadGrid(), loadReservations()]);
  }, [loadGrid, loadReservations]);

  // ── Initial load + polling ────────────────────────────────────────────────────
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

  // ── Countdown — track earliest expiry ────────────────────────────────────────
  useEffect(() => {
    if (countRef.current) clearInterval(countRef.current);
    const active = myReservations.filter((r) => r.state === 'RESERVED');
    if (!active.length) { setSecondsLeft(0); return; }

    const tick = () => {
      const now = Date.now();
      const expiredSlots = active
        .filter((r) => new Date(r.expiresAt).getTime() <= now)
        .map((r) => r.slotNumber);

      if (expiredSlots.length > 0) {
        setCart((c) => c.filter((s) => !expiredSlots.includes(s)));
        setMyReservations((prev) => prev.filter((r) => !expiredSlots.includes(r.slotNumber)));
        setCells((prev) => prev.map((cell) =>
          expiredSlots.includes(cell.slotNumber)
            ? { ...cell, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
            : cell
        ));
      }

      const earliest = Math.min(...active.map((r) => new Date(r.expiresAt).getTime()));
      const left = Math.max(0, Math.floor((earliest - now) / 1000));
      if (mountedRef.current) setSecondsLeft(left);
      if (left === 0) {
        if (countRef.current) clearInterval(countRef.current);
        setTimeout(() => { if (mountedRef.current) refresh(); }, 2000);
      }
    };
    tick();
    countRef.current = setInterval(tick, 1000);
    return () => { if (countRef.current) clearInterval(countRef.current); };
  }, [myReservations, refresh]);

  // ── Toggle slot in/out of cart ────────────────────────────────────────────────
  const toggleSlot = useCallback(async (slotNumber: number) => {
    setError(null);
    const inCart = cartRef.current.includes(slotNumber);

    // ── Guest (not authenticated): local cart only, no API calls ──────────────
    if (!isAuthenticated) {
      const cell = cellsRef.current.find((c) => c.slotNumber === slotNumber);
      if (inCart) {
        setCart((c) => c.filter((s) => s !== slotNumber));
        setCells((prev) => prev.map((c) =>
          c.slotNumber === slotNumber
            ? { ...c, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
            : c
        ));
      } else {
        if (!cell || cell.state !== 'AVAILABLE') return;
        setCart((c) => [...c, slotNumber]);
        setCells((prev) => prev.map((c) =>
          c.slotNumber === slotNumber ? { ...c, state: 'MINE' as const, isOwn: true } : c
        ));
      }
      return;
    }

    // ── Authenticated: reserve via API ────────────────────────────────────────
    if (inCart) {
      // Never release a CONFIRMED (paid) slot
      const cell = cellsRef.current.find((c) => c.slotNumber === slotNumber);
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
        setCells((prev) => prev.map((c) =>
          c.slotNumber === slotNumber
            ? { ...c, state: 'MINE' as const, isOwn: true }
            : c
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
        setCells((prev) => prev.map((c) =>
          c.slotNumber === slotNumber
            ? { ...c, state: 'AVAILABLE' as const, isOwn: false }
            : c
        ));
        setError(e instanceof Error ? e.message : 'Could not reserve slot');
        throw e;
      }
    }
  }, [raffleId, loadGrid, isAuthenticated]);

  // ── Remove single slot from cart ──────────────────────────────────────────────
  const removeFromCart = useCallback(async (slotNumber: number) => {
    setError(null);
    if (!isAuthenticated) {
      setCart((c) => c.filter((s) => s !== slotNumber));
      setCells((prev) => prev.map((c) =>
        c.slotNumber === slotNumber
          ? { ...c, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
          : c
      ));
      return;
    }
    const cell = cellsRef.current.find((c) => c.slotNumber === slotNumber);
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
  }, [raffleId, loadGrid, isAuthenticated]);

  // ── Clear cart (only RESERVED slots — skip CONFIRMED/paid) ───────────────────
  const clearCart = useCallback(async () => {
    setError(null);
    if (!isAuthenticated) {
      setCart([]);
      setCells((prev) => prev.map((c) =>
        c.isOwn ? { ...c, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null } : c
      ));
      return;
    }
    const currentCart = cartRef.current;
    const currentCells = cellsRef.current;
    const confirmedSlots = new Set(
      currentCells
        .filter((c) => c.state === 'CONFIRMED' && currentCart.includes(c.slotNumber))
        .map((c) => c.slotNumber)
    );
    const releasable = currentCart.filter((s) => !confirmedSlots.has(s));
    setCart(Array.from(confirmedSlots));
    setMyReservations([]);
    setCells((prev) => prev.map((cell) =>
      releasable.includes(cell.slotNumber)
        ? { ...cell, state: 'AVAILABLE' as const, isOwn: false, buyerInitial: null, expiresAt: null }
        : cell
    ));
    await Promise.allSettled(releasable.map((slot) => authApi.releaseSlot(raffleId, slot)));
    await loadGrid();
  }, [raffleId, loadGrid, isAuthenticated]);

  const confirmAll = useCallback(async () => {
    setError(null);
    await loadGrid();
    await loadReservations();
  }, [loadGrid, loadReservations]);

  // ── Compute best discount — mirrors server DiscountService.calcDiscount() ─────
  const calcDiscount = useCallback((pendingCount: number, subtotalCents: number): { discountCents: number; discountLabel: string } => {
    if (pendingCount < 2 || !discountRules.length) return { discountCents: 0, discountLabel: '' };
    const eligible = discountRules
      .filter((r) => r.minTickets <= pendingCount && (r.raffleId === raffleId || r.raffleId === null))
      .sort((a, b) => {
        // raffle-specific wins over global; then highest minTickets wins
        if (a.raffleId && !b.raffleId) return -1;
        if (!a.raffleId && b.raffleId) return 1;
        return b.minTickets - a.minTickets;
      });
    if (!eligible.length) return { discountCents: 0, discountLabel: '' };
    const best = eligible[0];
    // Discount applies only to the qualifying `minTickets` portion, not the full subtotal
    const pricePerTicket = subtotalCents / pendingCount;
    const qualifyingCents = Math.round(pricePerTicket * best.minTickets);
    const dc = best.discountType === 'FIXED'
      ? Math.min(Math.round(Number(best.discountValue) * 100), qualifyingCents)
      : Math.min(Math.round(qualifyingCents * (Number(best.discountValue) / 100)), qualifyingCents);
    return { discountCents: dc, discountLabel: best.label || '' };
  }, [discountRules, raffleId]);

  return {
    cells, loading, error,
    cart, myReservations, secondsLeft,
    feePercent, feeFixedCents,
    calcDiscount,
    isAuthenticated,
    toggleSlot, removeFromCart, clearCart, confirmAll, refresh,
  };
}
