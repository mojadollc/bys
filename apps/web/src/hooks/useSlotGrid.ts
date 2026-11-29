'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '@/lib/auth/api';
import type { SlotCell, SlotReservation } from '@bys/types';

export const RESERVATION_TTL_MS = 300_000; // 5 min — mirrors backend
const POLL_INTERVAL_MS = 8_000;            // refresh grid every 8 s

export interface SlotGridState {
  cells: SlotCell[];
  loading: boolean;
  error: string | null;
  myReservation: SlotReservation | null;
  secondsLeft: number;          // countdown for active reservation
  isAuthenticated: boolean;
  // actions
  selectSlot:  (slotNumber: number) => Promise<void>;
  confirmSlot: () => Promise<void>;
  releaseSlot: () => Promise<void>;
  refresh:     () => Promise<void>;
}

export function useSlotGrid(raffleId: string, isAuthenticated: boolean): SlotGridState {
  const [cells, setCells]               = useState<SlotCell[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [myReservation, setMyReservation] = useState<SlotReservation | null>(null);
  const [secondsLeft, setSecondsLeft]   = useState(0);

  const pollRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // ── Load grid ───────────────────────────────────────────────────────────────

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

  const loadReservation = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await authApi.getMyReservation(raffleId);
      if (mountedRef.current) setMyReservation(res);
    } catch {
      if (mountedRef.current) setMyReservation(null);
    }
  }, [raffleId, isAuthenticated]);

  const refresh = useCallback(async () => {
    await Promise.all([loadGrid(), loadReservation()]);
  }, [loadGrid, loadReservation]);

  // ── Initial load + polling ──────────────────────────────────────────────────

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

  // ── Expiry countdown ────────────────────────────────────────────────────────

  useEffect(() => {
    if (countRef.current) clearInterval(countRef.current);
    if (!myReservation || myReservation.state !== 'RESERVED') { setSecondsLeft(0); return; }

    const tick = () => {
      const left = Math.max(0, Math.floor((new Date(myReservation.expiresAt).getTime() - Date.now()) / 1000));
      if (mountedRef.current) setSecondsLeft(left);
      if (left === 0) {
        if (countRef.current) clearInterval(countRef.current);
        // Reservation expired — refresh grid to reflect new state
        refresh();
      }
    };
    tick();
    countRef.current = setInterval(tick, 1000);
    return () => { if (countRef.current) clearInterval(countRef.current); };
  }, [myReservation, refresh]);

  // ── Actions ─────────────────────────────────────────────────────────────────

  const selectSlot = useCallback(async (slotNumber: number) => {
    setError(null);
    try {
      const { reservation } = await authApi.reserveSlot(raffleId, slotNumber);
      setMyReservation(reservation as SlotReservation);
      await loadGrid();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not reserve slot');
      throw e;
    }
  }, [raffleId, loadGrid]);

  const confirmSlot = useCallback(async () => {
    if (!myReservation) return;
    setError(null);
    try {
      // Server already confirmed the slot when payment succeeded — just refresh
      await loadReservation();
      await loadGrid();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not refresh slot');
      throw e;
    }
  }, [raffleId, myReservation, loadGrid, loadReservation]);

  const releaseSlot = useCallback(async () => {
    if (!myReservation) return;
    setError(null);
    try {
      await authApi.releaseSlot(raffleId, myReservation.slotNumber);
      setMyReservation(null);
      setSecondsLeft(0);
      await loadGrid();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not release slot');
      throw e;
    }
  }, [raffleId, myReservation, loadGrid]);

  return {
    cells, loading, error, myReservation, secondsLeft,
    isAuthenticated, selectSlot, confirmSlot, releaseSlot, refresh,
  };
}
