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
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-[9998] bg-black/50"
            onClick={dismiss}
            aria-hidden="true"
          />

          {/* Bottom sheet */}
          <div
            className="fixed bottom-0 left-0 right-0 z-[9999] bg-white rounded-t-3xl shadow-2xl"
            style={{
              paddingBottom: 'env(safe-area-inset-bottom)',
              animation: 'pwaSheetUp 0.35s cubic-bezier(0.32,0.72,0,1) forwards',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Install BYS app"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3">
              <div className="w-9 h-1 rounded-full bg-gray-200" />
            </div>

            <div className="px-6 pt-5 pb-8">
              {/* App identity */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 shadow-md">
                  <Image
                    src="/icons/icon-192.png"
                    alt="BYS"
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 font-bold text-lg leading-tight">BYS Raffle</p>
                  <p className="text-gray-500 text-sm">bys.beegoo.app</p>
                  <div className="flex items-center gap-0.5 mt-1">
                    {[1,2,3,4,5].map((i) => (
                      <svg key={i} className="w-3.5 h-3.5 fill-amber-400" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                      </svg>
                    ))}
                  </div>
                </div>
              </div>

              {/* iOS steps */}
              {isIOS && showSteps && (
                <div className="mb-5 space-y-3">
                  {[
                    { icon: Share, text: 'Tap the Share button in Safari' },
                    { icon: Plus,  text: 'Tap "Add to Home Screen"' },
                  ].map(({ icon: Icon, text }, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4 text-gray-600" />
                      </div>
                      <p className="text-gray-700 text-sm">{text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Install button */}
              {!showSteps ? (
                <button
                  onClick={handleInstall}
                  disabled={installing}
                  className="w-full py-4 rounded-2xl font-bold text-base text-white
                             bg-[#f97316] active:bg-[#ea6c0a]
                             transition-colors disabled:opacity-60 touch-manipulation"
                >
                  {installing ? 'Installing…' : isIOS ? 'Add to Home Screen' : 'Add to Home Screen'}
                </button>
              ) : (
                <button
                  onClick={dismiss}
                  className="w-full py-4 rounded-2xl font-bold text-base text-white
                             bg-[#f97316] active:bg-[#ea6c0a] transition-colors touch-manipulation"
                >
                  Done ✓
                </button>
              )}

              {/* Not now */}
              <button
                onClick={dismiss}
                className="w-full mt-3 py-3 text-sm text-gray-400 font-medium touch-manipulation"
              >
                Not now
              </button>
            </div>
          </div>
        </>
      )}
    </Ctx.Provider>
  );
}
