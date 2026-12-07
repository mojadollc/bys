'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Ticket, Tv2, LayoutDashboard, Grid3X3, Download, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { usePWAInstallCtx } from '@/components/pwa/PWAProvider';
import { useCartStore } from '@/hooks/useCartStore';

const BASE_TABS = [
  { href: '/',          label: 'Home',       icon: Home },
  { href: '/raffles',   label: 'Raffles',    icon: Ticket },
  { href: '/arena',     label: 'Arena',      icon: Tv2 },
  { href: '/dashboard', label: 'My Tickets', icon: LayoutDashboard },
  { href: '/vehicles',  label: 'Prizes',     icon: Grid3X3 },
];

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { canInstall, isInstalled, openModal } = usePWAInstallCtx();
  const cartCount = useCartStore((s) => s.count);
  const onCartPage = pathname.startsWith('/raffles/');

  if (pathname.startsWith('/admin')) return null;
  if (pathname.startsWith('/dashboard')) return null;
  if (pathname.startsWith('/arena/live')) return null;

  // Replace last tab with Install when app is installable and not yet installed
  const showInstall = canInstall && !isInstalled;
  const tabs = showInstall ? BASE_TABS.slice(0, 4) : BASE_TABS;

  // Hide MobileNav when sticky cart bar is showing (on raffle pages with items in cart)
  // so they don't overlap
  if (onCartPage && cartCount > 0) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden admin-bottom-nav"
    >
      <div className="bg-white border-t border-slate-200 shadow-[0_-2px_16px_rgba(0,0,0,0.08)]">
        <div className={cn('grid h-16', showInstall ? 'grid-cols-5' : 'grid-cols-5')}>

          {tabs.map(({ href, label, icon: Icon }) => {
            const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
            const isDashboard = href === '/dashboard';

            return (
              <Link
                key={href}
                href={isDashboard && !user ? '/auth/login?from=/dashboard' : href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 relative transition-colors duration-150',
                  isActive ? 'text-brand-500' : 'text-slate-400',
                )}
              >
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-brand-500" />
                )}
                <div className={cn(
                  'relative flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150',
                  isActive && 'bg-brand-500/10',
                )}>
                  <Icon className={cn('w-5 h-5', isActive && 'drop-shadow-[0_0_6px_rgba(249,115,22,0.6)]')} />
                  {isDashboard && user && !isActive && (
                    <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-brand-500 border border-white" />
                  )}
                </div>
                <span className={cn(
                  'text-[10px] font-semibold leading-none',
                  isActive ? 'text-brand-500' : 'text-slate-400',
                )}>
                  {label}
                </span>
              </Link>
            );
          })}

          {/* Install App tab — glows orange to draw attention */}
          {showInstall && (
            <button
              onClick={openModal}
              className="flex flex-col items-center justify-center gap-1 relative text-[#f97316]"
            >
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#f97316] animate-pulse" />
              <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-[#f97316]/15">
                <Download className="w-5 h-5 drop-shadow-[0_0_6px_rgba(249,115,22,0.9)]" />
                {/* Pulsing dot */}
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#f97316] border-2 border-dark-900 animate-pulse" />
              </div>
              <span className="text-[10px] font-black leading-none text-[#f97316]">Install</span>
            </button>
          )}

        </div>
      </div>
    </nav>
  );
}
