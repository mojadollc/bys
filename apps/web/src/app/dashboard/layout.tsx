'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { authApi } from '@/lib/auth/api';
import { Loader2 } from 'lucide-react';
import { UserTour } from '@/components/tour/UserTour';
import { ChatWidget } from '@/components/support/ChatWidget';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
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

  return (
    <div className="min-h-screen bg-dark-900 flex pt-[var(--nav-height)]">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <DashboardSidebar unreadCount={unread} />
      </div>

      {/* Main */}
      <div className="flex-1 overflow-auto">
        {/* Mobile nav strip */}
        <div className="lg:hidden bg-dark-800 border-b border-dark-500 px-4 py-3 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {[
              { href: '/dashboard',               label: 'Overview' },
              { href: '/dashboard/tickets',       label: 'Tickets' },
              { href: '/dashboard/orders',        label: 'Orders' },
              { href: '/dashboard/referrals',     label: 'Referrals' },
              { href: '/dashboard/rewards',       label: 'Rewards' },
              { href: '/dashboard/notifications', label: `Notifications${unread > 0 ? ` (${unread})` : ''}` },
              { href: '/dashboard/profile',       label: 'Profile' },
              { href: '/dashboard/security',      label: 'Security' },
            ].map(({ href, label }) => (
              <a key={href} href={href} className="px-3 py-1.5 rounded-lg bg-dark-700 text-dark-100 hover:text-white text-xs font-medium whitespace-nowrap transition-colors">
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="p-6 lg:p-8 max-w-5xl">
          {children}
        </div>
      </div>
      <UserTour />
      <ChatWidget />
    </div>
  );
}
