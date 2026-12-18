'use client';

import { useEffect, useState } from 'react';
import { getFcmToken } from '@/lib/firebase';
import { authApi } from '@/lib/auth/api';
import { tokenStore } from '@/lib/auth/tokens';

export function FcmPrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show if logged in, notifications supported, not yet granted/denied
    if (!tokenStore.getAccess()) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission !== 'default') return;
    // Delay longer so it doesn't clash with the PWA install banner (which shows at 3s)
    const t = setTimeout(() => setShow(true), 12000);
    return () => clearTimeout(t);
  }, []);

  async function handleAllow() {
    setShow(false);
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;
    const token = await getFcmToken();
    if (token) {
      authApi.saveFcmToken(token, navigator.userAgent).catch(() => {});
    }
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[300] w-[calc(100%-2rem)] max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl p-4 flex gap-3 items-start">
      <span className="text-2xl">🔔</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">Enable push notifications</p>
        <p className="text-xs text-zinc-500 mt-0.5">Get instant alerts when your payment is confirmed.</p>
        <div className="flex gap-2 mt-3">
          <button
            onClick={handleAllow}
            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold py-1.5 rounded-lg transition-colors"
          >
            Allow
          </button>
          <button
            onClick={() => setShow(false)}
            className="flex-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-semibold py-1.5 rounded-lg transition-colors"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
