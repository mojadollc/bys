'use client';
import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import Image from 'next/image';
import { Share, Plus } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// ── Shared context so MobileNav can trigger the modal ────────────────────────
interface PWAInstallCtx {
  canInstall: boolean;
  isInstalled: boolean;
  openModal: () => void;
}
const Ctx = createContext<PWAInstallCtx>({ canInstall: false, isInstalled: false, openModal: () => {} });
export const usePWAInstallCtx = () => useContext(Ctx);

// ── Service Worker ────────────────────────────────────────────────────────────
export function PWAProvider() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => { setInterval(() => reg.update(), 60 * 60 * 1000); })
      .catch((err) => console.warn('[SW]', err));
  }, []);
  return null;
}

const DISMISS_KEY = 'bys-pwa-dismissed-at';
const COOLDOWN_MS = 1000 * 60 * 60 * 24; // 1 day cooldown (was 3 days)

let _deferredPrompt: BeforeInstallPromptEvent | null = null;

export function PWAInstallBanner({ children }: { children?: React.ReactNode }) {
  const [canInstall,  setCanInstall]  = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS,       setIsIOS]       = useState(false);
  const [visible,     setVisible]     = useState(false);
  const [installing,  setInstalling]  = useState(false);
  const [showSteps,   setShowSteps]   = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Already running as installed PWA — don't show
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    ) { setIsInstalled(true); return; }

    // iOS Safari — no beforeinstallprompt, show manual steps
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    if (ios) {
      setIsIOS(true); setCanInstall(true); scheduleAutoShow(); return;
    }

    // Chrome / Edge / Samsung Internet on Android + Desktop
    const handler = (e: Event) => {
      e.preventDefault();
      _deferredPrompt = e as BeforeInstallPromptEvent;
      setCanInstall(true);
      scheduleAutoShow();
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true); setCanInstall(false); setVisible(false); _deferredPrompt = null;
    });
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function scheduleAutoShow() {
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (dismissedAt && Date.now() - Number(dismissedAt) < COOLDOWN_MS) return;
    setTimeout(() => setVisible(true), 2500);
  }

  const openModal = useCallback(() => { setShowSteps(false); setVisible(true); }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  }

  async function handleInstall() {
    if (isIOS) { setShowSteps(true); return; }
    if (!_deferredPrompt) return;
    setInstalling(true);
    await _deferredPrompt.prompt();
    const { outcome } = await _deferredPrompt.userChoice;
    _deferredPrompt = null;
    setInstalling(false);
    if (outcome === 'accepted') { setIsInstalled(true); setVisible(false); }
    setCanInstall(false);
  }

  return (
    <Ctx.Provider value={{ canInstall, isInstalled, openModal }}>
      {children}
      {visible && !isInstalled && (
        <div
          className="fixed right-4 z-[9999]"
          style={{
            bottom: 'calc(var(--mobile-nav-height, 4rem) + 0.75rem)',
            animation: 'pwaSheetUp 0.4s cubic-bezier(0.32,0.72,0,1) forwards',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Install BYS app"
        >
          {/* Dismiss X — floats top-right of card */}
          <button
            onClick={dismiss}
            className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full bg-[#333] border border-[#444] flex items-center justify-center text-[#aaa] hover:text-white transition-colors shadow-md"
            aria-label="Dismiss"
          >
            <Plus className="w-3 h-3 rotate-45" />
          </button>

          {/* Card */}
          <div className="w-72 bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.25)] overflow-hidden">
            {/* Top banner */}
            <div className="bg-gradient-to-r from-[#ea6c0a] to-[#f97316] px-4 pt-4 pb-5 flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/20 flex-shrink-0 shadow-md">
                <Image src="/icons/icon-192.png" alt="BYS" width={48} height={48} className="w-full h-full object-cover" unoptimized />
              </div>
              <div>
                <p className="text-white font-black text-base leading-tight">BYS Raffle App</p>
                <p className="text-white/80 text-xs mt-0.5">Get the full experience 🚀</p>
              </div>
            </div>

            {/* Body */}
            <div className="px-4 py-3 space-y-2">
              {[
                { emoji: '⚡', text: 'Faster loading, works offline' },
                { emoji: '🔔', text: 'Instant draw & winner alerts' },
                { emoji: '🏠', text: 'Lives on your home screen' },
              ].map(({ emoji, text }) => (
                <div key={text} className="flex items-center gap-2.5">
                  <span className="text-base leading-none">{emoji}</span>
                  <span className="text-slate-700 text-xs">{text}</span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="px-4 pb-4">
              <button
                onClick={handleInstall}
                disabled={installing}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white text-sm font-black shadow-[0_4px_16px_rgba(249,115,22,0.4)] active:scale-95 transition-transform disabled:opacity-60"
              >
                {installing ? 'Installing…' : isIOS ? '📲 Add to Home Screen' : '📲 Install App — It\'s Free'}
              </button>
            </div>

            {/* iOS steps */}
            {isIOS && showSteps && (
              <div className="px-4 pb-4 space-y-2 border-t border-slate-100 pt-3">
                {[
                  { icon: Share, text: 'Tap the Share button in Safari' },
                  { icon: Plus,  text: 'Tap "Add to Home Screen"' },
                ].map(({ icon: Icon, text }, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-orange-50 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3.5 h-3.5 text-[#f97316]" />
                    </div>
                    <p className="text-slate-600 text-xs">{text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chat-bubble tail */}
          <div className="absolute -bottom-2 right-6 w-4 h-4 bg-white rotate-45 shadow-[2px_2px_4px_rgba(0,0,0,0.08)]" />
        </div>
      )}
    </Ctx.Provider>
  );
}
