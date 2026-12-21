'use client';

import { Suspense, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { getFcmToken } from '@/lib/firebase';
import { authApi } from '@/lib/auth/api';
import { tokenStore } from '@/lib/auth/tokens';

const STORAGE_KEY = 'push_permission_asked';

function FcmPromptInner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission !== 'default') return;
    if (localStorage.getItem(STORAGE_KEY)) return;
    // Show after a short delay so the page has loaded first
    const t = setTimeout(() => setShow(true), 1500);
    return () => clearTimeout(t);
  }, []);

  async function handleAllow() {
    setShow(false);
    localStorage.setItem(STORAGE_KEY, '1');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;
      const token = await getFcmToken();
      if (token && tokenStore.getAccess()) {
        authApi.saveFcmToken(token, navigator.userAgent).catch(() => {});
      }
    } catch { /* ignore */ }
  }

  function handleDecline() {
    localStorage.setItem(STORAGE_KEY, '1');
    setShow(false);
  }

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-sm bg-[#111] border border-white/10 rounded-3xl p-7 flex flex-col items-center text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-5">
          <Bell className="w-7 h-7 text-amber-400" />
        </div>

        <h2 className="text-white font-black text-xl mb-2">Stay in the Loop 🔔</h2>
        <p className="text-white/60 text-sm leading-relaxed mb-6">
          Allow notifications to get instant updates when your ticket purchase is confirmed, draw results are announced, and when you win!
        </p>

        <button
          onClick={handleAllow}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all min-h-[56px] mb-3"
        >
          <Bell className="w-5 h-5" /> Allow Notifications
        </button>

        <button
          onClick={handleDecline}
          className="flex items-center gap-1.5 text-white/30 hover:text-white/50 text-sm transition-colors py-1"
        >
          <X className="w-3.5 h-3.5" /> No thanks
        </button>
      </div>
    </div>
  );
}

export function FcmPrompt() {
  return (
    <Suspense>
      <FcmPromptInner />
    </Suspense>
  );
}
