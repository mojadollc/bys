'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { authApi } from '@/lib/auth/api';
import { Loader2, LayoutDashboard, Ticket, ShoppingBag, Bell, User } from 'lucide-react';
import { UserTour } from '@/components/tour/UserTour';
import { ChatWidget } from '@/components/support/ChatWidget';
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

  const BOTTOM_NAV = [
    { href: '/dashboard',               icon: LayoutDashboard, label: 'Home' },
    { href: '/dashboard/tickets',       icon: Ticket,          label: 'Tickets' },
    { href: '/dashboard/orders',        icon: ShoppingBag,     label: 'Orders' },
    { href: '/dashboard/notifications', icon: Bell,            label: 'Alerts', badge: unread },
    { href: '/dashboard/profile',       icon: User,            label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-dark-900 flex pt-[var(--nav-height)]">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <DashboardSidebar unreadCount={unread} />
      </div>

      {/* Main — add bottom padding on mobile for the tab bar */}
      <div className="flex-1 overflow-auto pb-20 lg:pb-0">
        <div className="p-4 lg:p-8 max-w-5xl">
          {children}
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-dark-900/95 backdrop-blur-md border-t border-dark-600"
           style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-stretch">
          {BOTTOM_NAV.map(({ href, icon: Icon, label, badge }) => {
            const active = href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);
            return (
              <Link key={href} href={href}
                className={cn(
                  'flex-1 flex flex-col items-center justify-center gap-1 py-2.5 relative transition-colors',
                  active ? 'text-brand-400' : 'text-dark-300 active:text-white',
                )}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {badge != null && badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-0.5 bg-brand-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span className={cn('text-[10px] font-semibold leading-none', active ? 'text-brand-400' : 'text-dark-400')}>
                  {label}
                </span>
                {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-brand-500 rounded-full" />}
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
