'use client';
import { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { getFcmToken } from '@/lib/firebase';
import { authApi } from '@/lib/auth/api';

interface Props {
  onDone: () => void;
}

export function PushPermissionModal({ onDone }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleAllow() {
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const token = await getFcmToken();
        if (token) {
          await authApi.saveFcmToken(token, navigator.userAgent).catch(() => {});
        }
      }
    } catch { /* browser may not support it */ }
    finally {
      localStorage.setItem('push_permission_asked', '1');
      setLoading(false);
      onDone();
    }
  }

  function handleDecline() {
    localStorage.setItem('push_permission_asked', '1');
    onDone();
  }

  return (
    <div
      className="fixed inset-0 z-[400] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-sm bg-[#111] border border-white/10 rounded-3xl p-7 flex flex-col items-center text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center mb-5">
          <Bell className="w-7 h-7 text-brand-400" />
        </div>

        <h2 className="text-white font-black text-xl mb-2">Enable Notifications 🔔</h2>
        <p className="text-white/60 text-sm leading-relaxed mb-6">
          Get instant confirmation when your ticket purchase is successful — right on your device. No spam, only important updates.
        </p>

        <button
          onClick={handleAllow}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px] mb-3"
        >
          {loading
            ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            : <><Bell className="w-5 h-5" /> Allow Notifications</>}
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
