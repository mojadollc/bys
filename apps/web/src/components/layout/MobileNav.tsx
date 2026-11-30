'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Ticket, Tv2, LayoutDashboard, Grid3X3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

const TABS = [
  { href: '/',          label: 'Home',      icon: Home },
  { href: '/raffles',   label: 'Raffles',   icon: Ticket },
  { href: '/arena',     label: 'Arena',     icon: Tv2 },
  { href: '/dashboard', label: 'My Tickets', icon: LayoutDashboard },
  { href: '/vehicles',  label: 'Prizes',    icon: Grid3X3 },
];

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  // Hide on admin pages
  if (pathname.startsWith('/admin')) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Frosted glass bar */}
      <div className="bg-dark-900/95 backdrop-blur-xl border-t border-dark-500/80 shadow-[0_-4px_24px_rgba(0,0,0,0.5)]">
        <div className="grid grid-cols-5 h-16">
          {TABS.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === '/' ? pathname === '/' : pathname.startsWith(href);
            const isDashboard = href === '/dashboard';

            return (
              <Link
                key={href}
                href={isDashboard && !user ? '/auth/login?from=/dashboard' : href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 relative transition-colors duration-150',
                  isActive ? 'text-brand-500' : 'text-dark-300 hover:text-dark-100',
                )}
              >
                {/* Active pill indicator */}
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-brand-500" />
                )}

                <div className={cn(
                  'relative flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150',
                  isActive && 'bg-brand-500/15',
                )}>
                  <Icon className={cn('w-5 h-5', isActive && 'drop-shadow-[0_0_6px_rgba(249,115,22,0.8)]')} />

                  {/* Unread dot for dashboard when logged in */}
                  {isDashboard && user && !isActive && (
                    <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-brand-500 border border-dark-900" />
                  )}
                </div>

                <span className={cn(
                  'text-[10px] font-semibold leading-none tracking-wide',
                  isActive ? 'text-brand-400' : 'text-dark-400',
                )}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
