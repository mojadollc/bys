'use client';
import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import Image from 'next/image';
import { X, Download, Share, Plus, Smartphone, Zap, Bell, WifiOff } from 'lucide-react';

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

// ── Constants ─────────────────────────────────────────────────────────────────
const DISMISS_KEY  = 'bys-pwa-dismissed-at';
const COOLDOWN_MS  = 1000 * 60 * 60 * 24 * 3; // 3 days before re-showing
const FEATURES = [
  { icon: Zap,        text: 'Instant load — no browser bar' },
  { icon: Bell,       text: 'Push notifications for draw results' },
  { icon: WifiOff,    text: 'Works offline — browse anywhere' },
  { icon: Smartphone, text: 'Feels like a native app' },
];

let _deferredPrompt: BeforeInstallPromptEvent | null = null;

// ── Main banner + context provider ───────────────────────────────────────────
export function PWAInstallBanner({ children }: { children?: React.ReactNode }) {
  const [canInstall,  setCanInstall]  = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS,       setIsIOS]       = useState(false);
  const [visible,     setVisible]     = useState(false);
  const [installing,  setInstalling]  = useState(false);
  const [showSteps,   setShowSteps]   = useState(false);

  // ── Detect environment ──────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Already installed (standalone / TWA) — never show
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    ) {
      setIsInstalled(true);
      return;
    }

    // Only show on mobile devices
    const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
    if (!isMobile) return;

    // iOS Safari — no beforeinstallprompt, show manual steps instead
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    if (ios) {
      setIsIOS(true);
      setCanInstall(true);
      scheduleAutoShow();
      return;
    }

    // Android / Chrome — wait for browser prompt
    const handler = (e: Event) => {
      e.preventDefault();
      _deferredPrompt = e as BeforeInstallPromptEvent;
      setCanInstall(true);
      scheduleAutoShow();
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setCanInstall(false);
      setVisible(false);
      _deferredPrompt = null;
    });
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function scheduleAutoShow() {
    // Check cooldown — only skip if dismissed within last 3 days
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (dismissedAt && Date.now() - Number(dismissedAt) < COOLDOWN_MS) return;
    // Show after 2.5 s
    setTimeout(() => setVisible(true), 2500);
  }

  const openModal = useCallback(() => {
    setShowSteps(false);
    setVisible(true);
  }, []);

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
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setVisible(false);
    }
    setCanInstall(false);
  }

  return (
    <Ctx.Provider value={{ canInstall, isInstalled, openModal }}>
      {children}
      {visible && !isInstalled && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
            onClick={dismiss}
            aria-hidden="true"
          />

          {/* Bottom sheet */}
          <div
            className="fixed bottom-0 left-0 right-0 z-[9999]"
            style={{
              paddingBottom: 'env(safe-area-inset-bottom)',
              animation: 'pwaSheetUp 0.38s cubic-bezier(0.32,0.72,0,1) forwards',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Install BYS app"
          >
            <div className="bg-[#111111] rounded-t-3xl border-t border-[#2d2d2d] shadow-[0_-12px_48px_rgba(0,0,0,0.7)] relative">

              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-0">
                <div className="w-10 h-1 rounded-full bg-[#2d2d2d]" />
              </div>

              {/* Close button */}
              <button
                onClick={dismiss}
                className="absolute top-3 right-4 w-8 h-8 rounded-full bg-[#1a1a1a] border border-[#2d2d2d]
                           flex items-center justify-center text-[#888] hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="px-5 pt-4 pb-7 space-y-5">

                {/* App identity row */}
                <div className="flex items-center gap-4">
                  <div className="w-[68px] h-[68px] rounded-2xl overflow-hidden flex-shrink-0 border border-[#2d2d2d] shadow-lg">
                    <Image
                      src="/icons/icon-192.png"
                      alt="BYS"
                      width={68}
                      height={68}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-black text-lg leading-tight">BYS Raffle</p>
                    <p className="text-white/60 text-sm font-medium">Build Your Success</p>
                    <p className="text-[#f97316] text-xs font-semibold mt-0.5">bys.beegoo.app</p>
                    <div className="flex items-center gap-0.5 mt-1">
                      {[1,2,3,4,5].map((i) => (
                        <svg key={i} className="w-3 h-3 fill-amber-400" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                        </svg>
                      ))}
                      <span className="text-white/40 text-[10px] ml-1">Trusted platform</span>
                    </div>
                  </div>
                </div>

                {/* Feature grid */}
                <div className="grid grid-cols-2 gap-2">
                  {FEATURES.map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5 bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl px-3 py-2.5">
                      <Icon className="w-4 h-4 text-[#f97316] flex-shrink-0" />
                      <span className="text-white text-xs font-medium leading-tight">{text}</span>
                    </div>
                  ))}
                </div>

                {/* iOS step-by-step */}
                {isIOS && showSteps && (
                  <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-4 space-y-3">
                    <p className="text-white text-sm font-bold mb-1">Add to Home Screen:</p>
                    {[
                      { icon: Share,      n: '1', text: 'Tap the Share icon at the bottom of Safari' },
                      { icon: Plus,       n: '2', text: 'Scroll and tap "Add to Home Screen"' },
                      { icon: Smartphone, n: '3', text: 'Tap "Add" — BYS icon appears on your home screen' },
                    ].map(({ icon: Icon, n, text }) => (
                      <div key={n} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-full bg-[#f97316]/20 border border-[#f97316]/30
                                        flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-[#f97316] text-xs font-black">{n}</span>
                        </div>
                        <div className="flex items-start gap-2 flex-1">
                          <Icon className="w-4 h-4 text-[#f97316] flex-shrink-0 mt-0.5" />
                          <p className="text-white/80 text-sm leading-snug">{text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* CTA button */}
                {!showSteps ? (
                  <button
                    onClick={handleInstall}
                    disabled={installing}
                    className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-base text-white
                               bg-gradient-to-r from-[#ea6c0a] to-[#f97316]
                               shadow-[0_4px_28px_rgba(249,115,22,0.45)]
                               active:scale-[0.98] transition-transform disabled:opacity-60"
                  >
                    <Download className="w-5 h-5" />
                    {installing
                      ? 'Installing…'
                      : isIOS
                      ? 'How to Install on iPhone / iPad'
                      : 'Install App — Free'}
                  </button>
                ) : (
                  <button
                    onClick={dismiss}
                    className="w-full py-4 rounded-2xl font-bold text-sm text-white
                               bg-[#1a1a1a] border border-[#2d2d2d]
                               active:scale-[0.98] transition-transform"
                  >
                    Got it — I'll add it now ✓
                  </button>
                )}

                <p className="text-white/30 text-xs text-center">
                  No app store · Free forever · Installs in seconds
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </Ctx.Provider>
  );
}
