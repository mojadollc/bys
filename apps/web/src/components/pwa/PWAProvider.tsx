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

const INSTALLED_KEY = 'bys-pwa-installed';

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

    // Already running as installed PWA — never show again
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true ||
      localStorage.getItem(INSTALLED_KEY) === 'true'
    ) { setIsInstalled(true); return; }

    // iOS Safari — no beforeinstallprompt, show manual steps
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    if (ios) {
      setIsIOS(true);
      setCanInstall(true);
      // Show on every load after 2s until installed
      setTimeout(() => setVisible(true), 2000);
      return;
    }

    // Android / Desktop Chrome — show on every page load after 2s
    // regardless of whether beforeinstallprompt has fired yet
    setCanInstall(true);
    setTimeout(() => setVisible(true), 2000);

    const handler = (e: Event) => {
      e.preventDefault();
      _deferredPrompt = e as BeforeInstallPromptEvent;
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      localStorage.setItem(INSTALLED_KEY, 'true');
      setIsInstalled(true); setCanInstall(false); setVisible(false); _deferredPrompt = null;
    });
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openModal = useCallback(() => { setShowSteps(false); setVisible(true); }, []);

  // "Maybe later" — only hides for this session, reappears on next refresh
  function dismiss() { setVisible(false); }

  async function handleInstall() {
    if (isIOS) { setShowSteps(true); return; }
    if (!_deferredPrompt) {
      // beforeinstallprompt not fired yet — show steps as fallback
      setShowSteps(true); return;
    }
    setInstalling(true);
    await _deferredPrompt.prompt();
    const { outcome } = await _deferredPrompt.userChoice;
    _deferredPrompt = null;
    setInstalling(false);
    if (outcome === 'accepted') {
      localStorage.setItem(INSTALLED_KEY, 'true');
      setIsInstalled(true); setVisible(false);
    }
    setCanInstall(false);
  }

  return (
    <Ctx.Provider value={{ canInstall, isInstalled, openModal }}>
      {children}
      {visible && !isInstalled && (
        <div
          className="fixed inset-0 z-[450] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          onClick={dismiss}
          role="dialog"
          aria-modal="true"
          aria-label="Install MyLuckyWheels app"
        >
          <div
            className="w-full max-w-sm bg-[#111] border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#ea6c0a] to-[#f97316] px-6 pt-6 pb-7 flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white flex-shrink-0 shadow-md flex items-center justify-center p-1">
                <Image
                  src="/icons/pwa-icon.png"
                  alt="MyLuckyWheels"
                  width={56}
                  height={56}
                  className="w-full h-full object-contain"
                  unoptimized
                />
              </div>
              <div>
                <p className="text-white font-black text-lg leading-tight">MyLuckyWheels</p>
                <p className="text-white/80 text-sm mt-0.5">Install for the best experience 🚀</p>
              </div>
            </div>

            {/* Benefits */}
            <div className="px-6 py-5 space-y-3">
              {[
                { emoji: '⚡', text: 'Faster loading, works offline' },
                { emoji: '🔔', text: 'Instant draw & winner alerts' },
                { emoji: '🏠', text: 'Quick access from your home screen' },
                { emoji: '🎟️', text: 'Check your tickets anytime, anywhere' },
              ].map(({ emoji, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <span className="text-xl leading-none">{emoji}</span>
                  <span className="text-white/80 text-sm">{text}</span>
                </div>
              ))}
            </div>

            {/* iOS / fallback steps */}
            {showSteps && (
              <div className="px-6 pb-4 space-y-2 border-t border-white/10 pt-4">
                {(isIOS
                  ? [
                      { icon: Share, text: 'Tap the Share button in Safari' },
                      { icon: Plus,  text: 'Tap "Add to Home Screen"' },
                    ]
                  : [
                      { icon: Share, text: 'Tap the browser menu (⋮)' },
                      { icon: Plus,  text: 'Tap "Add to Home Screen" or "Install App"' },
                    ]
                ).map(({ icon: Icon, text }, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3.5 h-3.5 text-[#f97316]" />
                    </div>
                    <p className="text-white/70 text-xs">{text}</p>
                  </div>
                ))}
              </div>
            )}

            {/* CTA */}
            <div className="px-6 pb-6 pt-2 space-y-3">
              <button
                onClick={handleInstall}
                disabled={installing}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
              >
                {installing
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : isIOS ? '📲 Add to Home Screen' : '📲 Install App — It\'s Free'}
              </button>
              <button
                onClick={dismiss}
                className="w-full flex items-center justify-center gap-1.5 text-white/30 hover:text-white/50 text-sm transition-colors py-1"
              >
                <Plus className="w-3.5 h-3.5 rotate-45" /> Maybe later
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
