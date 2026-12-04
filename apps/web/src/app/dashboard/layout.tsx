'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { authApi } from '@/lib/auth/api';
import { Loader2 } from 'lucide-react';
import { UserTour } from '@/components/tour/UserTour';
import { ChatWidget } from '@/components/support/ChatWidget';
import { GuestUpgradeBanner } from '@/components/auth/GuestUpgradeBanner';
import { DashboardMobileNav } from '@/components/dashboard/DashboardMobileNav';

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

      {/* Main — reserve space for mobile tab bar + safe-area inset */}
      <div className="flex-1 overflow-auto pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <div className="p-4 lg:p-8 max-w-5xl space-y-4">
          <GuestUpgradeBanner />
          {children}
        </div>
      </div>

      <DashboardMobileNav unreadCount={unread} />

      <UserTour />
      <ChatWidget />
    </div>
  );
}
