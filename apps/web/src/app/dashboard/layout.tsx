'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { authApi } from '@/lib/auth/api';
import { Loader2, Home, Ticket, ShoppingBag, Tv2, User, Settings } from 'lucide-react';
import { UserTour } from '@/components/tour/UserTour';
import { ChatWidget } from '@/components/support/ChatWidget';
import { GuestUpgradeBanner } from '@/components/auth/GuestUpgradeBanner';
import { cn } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login?from=/dashboard');
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      authApi.getNotifications()
        .then((data: unknown) => {
          const notifications = data as Array<{ isRead: boolean }>;
          setUnread(notifications.filter((n) => !n.isRead).length);
        })
        .catch(() => {});
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const isStaff = user.role === 'ADMIN' || user.role === 'SUB_ADMIN';

  const BOTTOM_NAV = [
    { href: '/dashboard',         icon: Home,        label: 'Home' },
    { href: '/dashboard/tickets', icon: Ticket,      label: 'Tickets' },
    { href: '/dashboard/orders',  icon: ShoppingBag, label: 'Orders' },
    { href: '/arena',             icon: Tv2,         label: 'Arena' },
    ...(isStaff
      ? [{ href: '/admin', icon: Settings, label: 'Admin', staff: true }]
      : [{ href: '/dashboard/profile', icon: User, label: 'Profile', staff: false }]
    ),
  ];

  return (
    <div className="min-h-screen bg-dark-900 flex pt-[var(--nav-height)]">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <DashboardSidebar unreadCount={unread} />
      </div>

      {/* Main — add bottom padding on mobile for the tab bar */}
      <div className="flex-1 overflow-auto pb-20 lg:pb-0">
        <div className="p-4 lg:p-8 max-w-5xl space-y-4">
          <GuestUpgradeBanner />
          {children}
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-dark-900/95 backdrop-blur-md border-t border-dark-600 admin-bottom-nav">
        <div className="flex items-stretch h-16">
          {BOTTOM_NAV.map(({ href, icon: Icon, label, staff }) => {
            const active = href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);
            return (
              <Link key={href} href={href}
                className={cn(
                  'flex-1 flex flex-col items-center justify-center gap-1 relative transition-colors',
                  active
                    ? staff ? 'text-indigo-400' : 'text-brand-400'
                    : 'text-dark-300 active:text-white',
                )}
              >
                {active && <span className={cn('absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full', staff ? 'bg-indigo-500' : 'bg-brand-500')} />}
                <div className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-xl transition-all',
                  active && (staff ? 'bg-indigo-500/15' : 'bg-brand-500/15'),
                )}>
                  <Icon className={cn('w-5 h-5', active && (staff ? 'drop-shadow-[0_0_6px_rgba(99,102,241,0.8)]' : 'drop-shadow-[0_0_6px_rgba(249,115,22,0.8)]'))} />
                </div>
                <span className={cn('text-[10px] font-semibold leading-none',
                  active ? (staff ? 'text-indigo-400' : 'text-brand-400') : 'text-dark-400'
                )}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <UserTour />
      <ChatWidget />
    </div>
  );
}
