'use client';
import { useCallback, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
const COOKIE = 'bys_vid';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function getOrCreateVisitorId(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  if (match) return decodeURIComponent(match[1]);
  // Generate a new UUID-like ID
  const id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
  document.cookie = `${COOKIE}=${encodeURIComponent(id)}; max-age=${COOKIE_MAX_AGE}; path=/; SameSite=Lax`;
  return id;
}

function getUtmParams() {
  if (typeof window === 'undefined') return {};
  const p = new URLSearchParams(window.location.search);
  return {
    utmSource:   p.get('utm_source')   ?? '',
    utmMedium:   p.get('utm_medium')   ?? '',
    utmCampaign: p.get('utm_campaign') ?? '',
  };
}

export function useVisitorTracking(userId?: string) {
  const visitorIdRef = useRef<string>('');

  useEffect(() => {
    visitorIdRef.current = getOrCreateVisitorId();
  }, []);

  const track = useCallback(async (
    type: string,
    extra?: {
      raffleId?: string;
      raffleTitle?: string;
      slotNumbers?: number[];
      metadata?: Record<string, unknown>;
    },
  ) => {
    const visitorId = visitorIdRef.current || getOrCreateVisitorId();
    if (!visitorId) return;

    const utm = getUtmParams();
    const payload = {
      visitorId,
      userId,
      type,
      referrer: typeof document !== 'undefined' ? document.referrer : '',
      ...utm,
      ...extra,
    };

    // Fire-and-forget — never await in render path
    fetch(`${API}/tracking/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => null);
  }, [userId]);

  const captureLead = useCallback(async (data: {
    name: string;
    email?: string;
    phone?: string;
    raffleId?: string;
    raffleTitle?: string;
    slotNumbers?: number[];
    consentGiven: boolean;
    source?: string;
  }) => {
    const visitorId = visitorIdRef.current || getOrCreateVisitorId();
    if (!visitorId) return false;

    try {
      const res = await fetch(`${API}/tracking/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorId, ...data }),
      });
      return res.ok;
    } catch { return false; }
  }, []);

  return { track, captureLead, getVisitorId: () => visitorIdRef.current || getOrCreateVisitorId() };
}

/** Standalone hook that auto-tracks page views and raffle views */
export function useAutoTrack(options?: {
  userId?: string;
  raffleId?: string;
  raffleTitle?: string;
}) {
  const { track } = useVisitorTracking(options?.userId);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const trackedRef = useRef<string>('');

  useEffect(() => {
    const key = `${pathname}?${searchParams.toString()}`;
    if (trackedRef.current === key) return;
    trackedRef.current = key;

    if (options?.raffleId) {
      track('RAFFLE_VIEW', { raffleId: options.raffleId, raffleTitle: options.raffleTitle });
    } else {
      track('PAGE_VIEW', { metadata: { path: pathname } });
    }
  }, [pathname, searchParams, track, options?.raffleId, options?.raffleTitle]);
}
