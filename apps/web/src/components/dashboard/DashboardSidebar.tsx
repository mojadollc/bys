'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Ticket, Users, Gift, Bell,
  User, Shield, LogOut, ChevronRight, ShoppingBag, Settings,
} from 'lucide-react';

const NAV = [
  { href: '/dashboard',               icon: LayoutDashboard, label: 'Overview' },
  { href: '/dashboard/tickets',       icon: Ticket,          label: 'My Tickets' },
  { href: '/dashboard/orders',        icon: ShoppingBag,     label: 'My Orders' },
  { href: '/dashboard/referrals',     icon: Users,           label: 'My Referrals' },
  { href: '/dashboard/rewards',       icon: Gift,            label: 'My Rewards' },
  { href: '/dashboard/notifications', icon: Bell,            label: 'Notifications' },
  { href: '/dashboard/profile',       icon: User,            label: 'Profile' },
  { href: '/dashboard/security',      icon: Shield,          label: 'Security' },
];

export function DashboardSidebar({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-64 flex-shrink-0 bg-[#111111] border-r border-[#2d2d2d] flex flex-col">
      {/* User info */}
      <div className="p-5 border-b border-[#2d2d2d]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-gradient flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.name?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">{user?.name}</p>
            <p className="text-[#888888] text-xs truncate">{user?.email}</p>
          </div>
        </div>
        {!user?.isEmailVerified && (
          <div className="mt-3 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs">
            ⚠️ Email not verified
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                active
                  ? 'bg-brand-500/15 text-brand-400 border border-brand-500/30'
                  : 'text-[#888888] hover:text-white hover:bg-white/5',
              )}
            >
              <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-brand-400' : 'text-[#555555] group-hover:text-white')} />
              <span className="flex-1">{label}</span>
              {label === 'Notifications' && unreadCount > 0 && (
                <span className="bg-brand-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
              {active && <ChevronRight className="w-3 h-3 text-brand-400" />}
            </Link>
          );
        })}
      </nav>

      {/* Admin shortcut */}
      {(user?.role === 'ADMIN' || user?.role === 'SUB_ADMIN') && (
        <div className="px-3 pb-2">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-500/20 transition-all">
            <Settings className="w-4 h-4" />
            <span className="flex-1">Admin Console</span>
          </Link>
        </div>
      )}

      {/* Logout */}
      <div className="p-3 border-t border-[#2d2d2d]">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#888888] hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
