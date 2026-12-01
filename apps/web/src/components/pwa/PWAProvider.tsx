'use client';
import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { X, Download, Share, Plus, Smartphone, Zap, Bell, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// ── Service Worker registration ───────────────────────────────────────────────
export function PWAProvider() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => { setInterval(() => reg.update(), 60 * 60 * 1000); })
      .catch((err) => console.warn('[SW] Registration failed:', err));
  }, []);
  return null;
}

// ── Install prompt hook ───────────────────────────────────────────────────────
let _deferredPrompt: BeforeInstallPromptEvent | null = null;

export function usePWAInstall() {
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Already running as standalone (installed)
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    // Detect iOS Safari (no beforeinstallprompt support)
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(ios);
    if (ios) {
      setCanInstall(true); // show iOS instructions
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      _deferredPrompt = e as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setCanInstall(false);
      _deferredPrompt = null;
    });
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = useCallback(async () => {
    if (!_deferredPrompt) return false;
    await _deferredPrompt.prompt();
    const { outcome } = await _deferredPrompt.userChoice;
    if (outcome === 'accepted') setIsInstalled(true);
    _deferredPrompt = null;
    setCanInstall(false);
    return outcome === 'accepted';
  }, []);

  return { canInstall, isInstalled, isIOS, install };
}

// ── PWA Install Modal ─────────────────────────────────────────────────────────
const FEATURES = [
  { icon: Zap,     text: 'Instant load — no browser bar' },
  { icon: Bell,    text: 'Push notifications for draw results' },
  { icon: WifiOff, text: 'Works offline — browse raffles anywhere' },
  { icon: Smartphone, text: 'Feels like a native app on your phone' },
];

const DISMISS_KEY = 'bys-pwa-dismissed-v2';

export function PWAInstallBanner() {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [showIOSSteps, setShowIOSSteps] = useState(false);

  // Show modal after 3 s on first visit (not if already dismissed)
  useEffect(() => {
    if (!canInstall || isInstalled) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    const t = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(t);
  }, [canInstall, isInstalled]);

  function dismiss() {
    setVisible(false);
    sessionStorage.setItem(DISMISS_KEY, '1');
  }

  async function handleInstall() {
    if (isIOS) {
      setShowIOSSteps(true);
      return;
    }
    setInstalling(true);
    await install();
    setInstalling(false);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm"
        onClick={dismiss}
        aria-hidden="true"
      />

      {/* Modal — slides up from bottom like a native sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[10000] animate-slide-up"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Install BYS app"
      >
        <div className="bg-dark-800 rounded-t-3xl border-t border-dark-500 shadow-[0_-8px_40px_rgba(0,0,0,0.6)] mx-0">

          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-dark-500" />
          </div>

          {/* Close */}
          <button
            onClick={dismiss}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center text-dark-300 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="px-6 pb-8 pt-2 space-y-5">

            {/* App identity */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 shadow-lg border border-dark-500">
                <Image src="/icons/icon-192.png" alt="BYS" width={64} height={64} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-white text-lg font-black leading-tight">BYS — Build Your Success</p>
                <p className="text-brand-400 text-sm font-semibold">bys.beegoo.app</p>
                <div className="flex items-center gap-1 mt-0.5">
                  {['★','★','★','★','★'].map((s, i) => (
                    <span key={i} className="text-amber-400 text-xs">{s}</span>
                  ))}
                  <span className="text-dark-300 text-xs ml-1">Trusted raffle platform</span>
                </div>
              </div>
            </div>

            {/* Features */}
            <div className="grid grid-cols-2 gap-2">
              {FEATURES.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 bg-dark-700 rounded-xl px-3 py-2.5">
                  <Icon className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span className="text-white text-xs font-medium leading-tight">{text}</span>
                </div>
              ))}
            </div>

            {/* iOS step-by-step instructions */}
            {isIOS && showIOSSteps && (
              <div className="bg-dark-700 border border-dark-500 rounded-2xl p-4 space-y-3">
                <p className="text-white text-sm font-bold">Add to Home Screen:</p>
                {[
                  { icon: Share, step: '1', text: 'Tap the Share button in Safari (box with arrow)' },
                  { icon: Plus,  step: '2', text: 'Scroll down and tap "Add to Home Screen"' },
                  { icon: Smartphone, step: '3', text: 'Tap "Add" — BYS appears on your home screen' },
                ].map(({ icon: Icon, step, text }) => (
                  <div key={step} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
                      <span className="text-brand-400 text-xs font-black">{step}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-1">
                      <Icon className="w-4 h-4 text-brand-400 flex-shrink-0" />
                      <p className="text-dark-100 text-sm">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CTA */}
            {!showIOSSteps && (
              <button
                onClick={handleInstall}
                disabled={installing}
                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl
                           bg-gradient-to-r from-brand-600 to-brand-500
                           text-white font-black text-base
                           shadow-[0_4px_24px_rgba(249,115,22,0.4)]
                           active:scale-[0.98] transition-all disabled:opacity-70"
              >
                <Download className="w-5 h-5" />
                {installing ? 'Installing…' : isIOS ? 'How to Install on iPhone' : 'Install App — It\'s Free'}
              </button>
            )}

            {showIOSSteps && (
              <button
                onClick={dismiss}
                className="w-full py-3.5 rounded-2xl bg-dark-700 border border-dark-500 text-white font-semibold text-sm active:scale-[0.98] transition-all"
              >
                Got it — I'll add it now
              </button>
            )}

            <p className="text-dark-400 text-xs text-center">
              No app store needed · Installs in seconds · Free forever
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
