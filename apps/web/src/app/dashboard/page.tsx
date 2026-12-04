'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Ticket, Gift, Bell, Users, ArrowRight, CheckCircle2, AlertCircle, PlayCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authApi, type DashboardSummary } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';
import { resetTour } from '@/components/tour/TourEngine';
import { USER_TOUR_KEY, UserTour } from '@/components/tour/UserTour';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    authApi.getDashboard()
      .then(setSummary)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = summary?.stats ?? { totalTickets: 0, activeTickets: 0, unreadNotifications: 0, rewardPoints: 0 };

  const STAT_CARDS = [
    { icon: Ticket, label: 'Total Tickets',        value: stats.totalTickets,         href: '/dashboard/tickets',       color: 'text-brand-500' },
    { icon: Ticket, label: 'Active Tickets',        value: stats.activeTickets,        href: '/dashboard/tickets',       color: 'text-emerald-500' },
    { icon: Gift,   label: 'Reward Points',         value: stats.rewardPoints,         href: '/dashboard/rewards',       color: 'text-purple-400' },
    { icon: Bell,   label: 'Unread Notifications',  value: stats.unreadNotifications,  href: '/dashboard/notifications', color: 'text-amber-400' },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-dark-300 text-sm">Good day 👋</p>
          <h1 className="text-2xl font-black text-white leading-tight">{user?.name?.split(' ')[0]}</h1>
        </div>
        <button
          onClick={() => { resetTour(USER_TOUR_KEY); setShowTour(true); }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-xl"
        >
          <PlayCircle className="w-3.5 h-3.5" /> Tour
        </button>
      </div>

      {/* Email verification banner */}
      {user && !user.isEmailVerified && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm flex-1">Verify your email to unlock all features.</p>
          <Link href="/auth/verify-email" className="text-xs font-bold text-amber-300 underline whitespace-nowrap">Verify →</Link>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {STAT_CARDS.map(({ icon: Icon, label, value, href, color }) => (
          <Link key={label} href={href} className="card p-4 active:scale-[0.97] transition-transform">
            <div className={`w-9 h-9 rounded-xl bg-dark-700 flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-black text-white">{loading ? '—' : value}</p>
            <p className="text-dark-300 text-xs mt-0.5 leading-tight">{label}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="card divide-y divide-dark-700">
        {[
          { href: '/raffles',              icon: Ticket,       color: 'bg-brand-500/10',   iconColor: 'text-brand-500',   title: 'Browse Raffles',    sub: 'Enter active draws' },
          { href: '/dashboard/referrals',  icon: Users,        color: 'bg-purple-500/10',  iconColor: 'text-purple-400',  title: 'Invite Friends',    sub: 'Earn 100 pts per referral' },
          { href: '/dashboard/profile',    icon: CheckCircle2, color: 'bg-emerald-500/10', iconColor: 'text-emerald-400', title: 'Complete Profile',  sub: 'Add phone & avatar' },
        ].map(({ href, icon: Icon, color, iconColor, title, sub }) => (
          <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3.5 active:bg-dark-700 transition-colors">
            <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold">{title}</p>
              <p className="text-dark-300 text-xs">{sub}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-dark-500 flex-shrink-0" />
          </Link>
        ))}
      </div>

      {/* Account info */}
      <div className="card p-4">
        <h2 className="text-sm font-bold text-dark-200 uppercase tracking-wider mb-3">Account</h2>
        <div className="space-y-0 divide-y divide-dark-700">
          {[
            ['Name',         user?.name],
            ['Email',        user?.email],
            ['Member Since', user?.createdAt ? formatDate(user.createdAt) : '—'],
            ['Referral Code', user?.referralCode],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-2.5">
              <span className="text-dark-300 text-sm">{label}</span>
              <span className="text-white text-sm font-medium truncate max-w-[55%] text-right">{value ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {showTour && <UserTour />}
    </div>
  );
}
