'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home, Ticket, ShoppingBag, Tv2,
  MoreHorizontal, Gift, Users, Bell,
  User, Shield, Settings, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

// ─── Tab definitions ──────────────────────────────────────────────────────────

const PRIMARY_TABS = [
  { href: '/dashboard',         icon: Home,        label: 'Home',    exact: true },
  { href: '/dashboard/tickets', icon: Ticket,      label: 'Tickets', exact: false },
  { href: '/dashboard/orders',  icon: ShoppingBag, label: 'Orders',  exact: false },
  { href: '/arena',             icon: Tv2,         label: 'Arena',   exact: false },
] as const;

const MORE_ITEMS = [
  { href: '/dashboard/rewards',       icon: Gift,     label: 'Rewards'       },
  { href: '/dashboard/referrals',     icon: Users,    label: 'Referrals'     },
  { href: '/dashboard/notifications', icon: Bell,     label: 'Notifications' },
  { href: '/dashboard/profile',       icon: User,     label: 'Profile'       },
  { href: '/dashboard/security',      icon: Shield,   label: 'Security'      },
] as const;

const ADMIN_ITEM = { href: '/admin', icon: Settings, label: 'Admin Console' } as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isTabActive(href: string, pathname: string, exact: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
}

function isMoreActive(pathname: string, isStaff: boolean) {
  return (
    MORE_ITEMS.some((item) => pathname === item.href || pathname.startsWith(item.href + '/')) ||
    (isStaff && (pathname === ADMIN_ITEM.href || pathname.startsWith(ADMIN_ITEM.href + '/')))
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DashboardMobileNav({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  const isStaff = user?.role === 'ADMIN' || user?.role === 'SUB_ADMIN';
  const moreActive = isMoreActive(pathname, isStaff);

  // Close sheet on route change
  useEffect(() => { setMoreOpen(false); }, [pathname]);

  // Close sheet on outside click / Escape
  useEffect(() => {
    if (!moreOpen) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { setMoreOpen(false); moreButtonRef.current?.focus(); }
    }
    function onPointer(e: MouseEvent) {
      if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }

    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [moreOpen]);

  // Trap focus inside sheet when open
  useEffect(() => {
    if (moreOpen) {
      const firstFocusable = sheetRef.current?.querySelector<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      firstFocusable?.focus();
    }
  }, [moreOpen]);

  return (
    <>
      {/* ── Backdrop ──────────────────────────────────────────────────────── */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
          aria-hidden="true"
        />
      )}

      {/* ── More sheet ────────────────────────────────────────────────────── */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="More navigation options"
        className={cn(
          'lg:hidden fixed left-0 right-0 z-40 transition-transform duration-300 ease-out',
          // Position just above the tab bar (4rem bar + safe-area)
          'bottom-[calc(4rem+env(safe-area-inset-bottom))]',
          moreOpen ? 'translate-y-0' : 'translate-y-[110%]',
        )}
      >
        <div className="mx-3 mb-2 bg-white border border-dark-500 rounded-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.12)] overflow-hidden">
          {/* Sheet header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-500">
            <span className="text-dark-100 text-sm font-bold">More</span>
            <button
              onClick={() => setMoreOpen(false)}
              aria-label="Close more menu"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-dark-300 hover:text-dark-100 hover:bg-dark-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* More items grid */}
          <div className="grid grid-cols-3 gap-px bg-dark-500">
            {MORE_ITEMS.map(({ href, icon: Icon, label }) => {
              const active = pathname === href || pathname.startsWith(href + '/');
              const isNotifications = label === 'Notifications';
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={isNotifications && unreadCount > 0 ? `${label}, ${unreadCount} unread` : label}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 py-4 bg-white transition-colors',
                    active ? 'text-brand-400' : 'text-dark-300 hover:text-dark-100 active:bg-dark-700',
                  )}
                >
                  <div className={cn(
                    'relative flex items-center justify-center w-10 h-10 rounded-xl transition-all',
                    active && 'bg-brand-500/15',
                  )}>
                    <Icon className={cn('w-5 h-5', active && 'drop-shadow-[0_0_6px_rgba(249,115,22,0.8)]')} />
                    {isNotifications && unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[1.1rem] h-[1.1rem] px-0.5 flex items-center justify-center rounded-full bg-brand-500 border border-dark-800 text-white text-[9px] font-black leading-none">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold leading-none',
                    active ? 'text-brand-400' : 'text-dark-400',
                  )}>
                    {label}
                  </span>
                </Link>
              );
            })}

            {/* Admin Console — staff only */}
            {isStaff && (() => {
              const active = pathname === ADMIN_ITEM.href || pathname.startsWith(ADMIN_ITEM.href + '/');
              return (
                <Link
                  href={ADMIN_ITEM.href}
                  aria-label="Admin Console"
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 py-4 bg-white transition-colors',
                    active ? 'text-indigo-600' : 'text-dark-300 hover:text-indigo-500 active:bg-dark-700',
                  )}
                >
                  <div className={cn(
                    'flex items-center justify-center w-10 h-10 rounded-xl transition-all',
                    active ? 'bg-indigo-500/15' : 'bg-indigo-500/5',
                  )}>
                    <Settings className={cn('w-5 h-5', active && 'drop-shadow-[0_0_6px_rgba(99,102,241,0.8)]')} />
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold leading-none',
                    active ? 'text-indigo-400' : 'text-dark-400',
                  )}>
                    Admin
                  </span>
                </Link>
              );
            })()}
          </div>
        </div>
      </div>

      {/* ── Bottom tab bar ────────────────────────────────────────────────── */}
      <nav
        aria-label="Dashboard navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-t border-dark-500 admin-bottom-nav"
      >
        <div
          className="grid grid-cols-5 h-16"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {PRIMARY_TABS.map(({ href, icon: Icon, label, exact }) => {
            const active = isTabActive(href, pathname, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 relative transition-colors duration-150',
                  active ? 'text-brand-500' : 'text-dark-300',
                )}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-brand-500" aria-hidden="true" />
                )}
                <div className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150',
                  active && 'bg-brand-500/15',
                )}>
                  <Icon className={cn('w-5 h-5', active && 'drop-shadow-[0_0_6px_rgba(249,115,22,0.8)]')} />
                </div>
                <span className={cn(
                  'text-[10px] font-semibold leading-none',
                  active ? 'text-brand-400' : 'text-dark-400',
                )}>
                  {label}
                </span>
              </Link>
            );
          })}

          {/* More button */}
          <button
            ref={moreButtonRef}
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="More navigation options"
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(
              'flex flex-col items-center justify-center gap-1 relative transition-colors duration-150',
              moreActive || moreOpen ? 'text-brand-500' : 'text-dark-300',
            )}
          >
            {(moreActive || moreOpen) && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-brand-500" aria-hidden="true" />
            )}
            <div className={cn(
              'relative flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150',
              (moreActive || moreOpen) && 'bg-brand-500/15',
            )}>
              <MoreHorizontal className={cn('w-5 h-5', (moreActive || moreOpen) && 'drop-shadow-[0_0_6px_rgba(249,115,22,0.8)]')} />
              {/* Dot when a "more" route is active but sheet is closed */}
              {moreActive && !moreOpen && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-brand-500 border border-dark-900" aria-hidden="true" />
              )}
            </div>
            <span className={cn(
              'text-[10px] font-semibold leading-none',
              moreActive || moreOpen ? 'text-brand-400' : 'text-dark-400',
            )}>
              More
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
