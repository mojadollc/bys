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
const COOLDOWN_MS = 1000 * 60 * 60 * 24 * 3;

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
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    ) { setIsInstalled(true); return; }

    const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
    if (!isMobile) return;

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    if (ios) {
      setIsIOS(true); setCanInstall(true); scheduleAutoShow(); return;
    }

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
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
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
          className="fixed left-1/2 -translate-x-1/2 z-[9999] md:hidden"
          style={{
            bottom: 'calc(4.5rem + env(safe-area-inset-bottom))',
            animation: 'pwaSheetUp 0.4s cubic-bezier(0.32,0.72,0,1) forwards',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Install BYS app"
        >
          <div className="flex items-center gap-3 bg-[#1a1a1a] border border-[#f97316]/40 rounded-2xl px-4 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.6),0_0_0_1px_rgba(249,115,22,0.15)] max-w-[calc(100vw-2rem)]">
            {/* App icon */}
            <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0">
              <Image src="/icons/icon-192.png" alt="BYS" width={40} height={40} className="w-full h-full object-cover" unoptimized />
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-bold leading-tight">Install BYS App</p>
              <p className="text-[#888] text-xs">Faster &amp; works offline</p>
            </div>

            {/* Install CTA */}
            <button
              onClick={handleInstall}
              disabled={installing}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white text-xs font-black shadow-[0_2px_12px_rgba(249,115,22,0.4)] active:scale-95 transition-transform disabled:opacity-60"
            >
              {installing ? '…' : isIOS ? 'Add' : 'Install'}
            </button>

            {/* Dismiss */}
            <button
              onClick={dismiss}
              className="flex-shrink-0 w-6 h-6 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#666] hover:text-white transition-colors"
              aria-label="Dismiss"
            >
              <Plus className="w-3.5 h-3.5 rotate-45" />
            </button>
          </div>

          {/* iOS steps — shown below the pill */}
          {isIOS && showSteps && (
            <div className="mt-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl px-4 py-3 space-y-2.5">
              {[
                { icon: Share, text: 'Tap the Share button in Safari' },
                { icon: Plus,  text: 'Tap "Add to Home Screen"' },
              ].map(({ icon: Icon, text }, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#2a2a2a] flex items-center justify-center flex-shrink-0">
                    <Icon className="w-3.5 h-3.5 text-[#f97316]" />
                  </div>
                  <p className="text-[#ccc] text-xs">{text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}
