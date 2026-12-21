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
    <div className="space-y-5 md:space-y-8">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[#888888] text-sm md:hidden">Good day 👋</p>
          <h1 className="text-2xl md:text-3xl font-black text-white leading-tight">
            <span className="md:hidden">{user?.name?.split(' ')[0]}</span>
            <span className="hidden md:inline">Welcome back, {user?.name?.split(' ')[0]} 👋</span>
          </h1>
          <p className="hidden md:block text-[#888888] mt-1">Here&apos;s what&apos;s happening with your MyLuckyWheels account.</p>
        </div>
        <button
          onClick={() => { resetTour(USER_TOUR_KEY); setShowTour(true); }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded-xl"
        >
          <PlayCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Take the </span>Tour
        </button>
      </div>

      {/* Email verification banner */}
      {user && !user.isEmailVerified && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <p className="text-sm flex-1 text-amber-900 font-medium">Verify your email to unlock all features.</p>
          <Link href="/auth/verify-email" className="text-xs font-bold text-amber-700 underline whitespace-nowrap">Verify →</Link>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {STAT_CARDS.map(({ icon: Icon, label, value, href, color }) => (
          <Link key={label} href={href} className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-4 md:p-5 active:scale-[0.97] hover:border-brand-500/40 transition-all group">
            <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center mb-3">
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl md:text-3xl font-black text-white">{loading ? '—' : value}</p>
            <p className="text-[#888888] text-xs mt-0.5 leading-tight">{label}</p>
            <ArrowRight className="w-3.5 h-3.5 text-[#555555] group-hover:text-brand-500 mt-2 transition-colors hidden md:block" />
          </Link>
        ))}
      </div>

      {/* Quick actions — mobile */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl divide-y divide-[#2d2d2d] md:hidden">
        {[
          { href: '/raffles',             icon: Ticket,       color: 'bg-brand-500/10',   iconColor: 'text-brand-500',   title: 'Browse Raffles',   sub: 'Enter active draws' },
          { href: '/dashboard/referrals', icon: Users,        color: 'bg-purple-500/10',  iconColor: 'text-purple-400',  title: 'Invite Friends',   sub: 'Earn 100 pts per referral' },
          { href: '/dashboard/profile',   icon: CheckCircle2, color: 'bg-emerald-500/10', iconColor: 'text-emerald-400', title: 'Complete Profile', sub: 'Add phone & avatar' },
        ].map(({ href, icon: Icon, color, iconColor, title, sub }) => (
          <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3.5 active:bg-white/5 transition-colors">
            <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold">{title}</p>
              <p className="text-[#888888] text-xs">{sub}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#555555] flex-shrink-0" />
          </Link>
        ))}
      </div>

      {/* Desktop quick actions */}
      <div className="hidden md:block">
        <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { href: '/raffles',             icon: Ticket,       color: 'bg-brand-500/10',   iconColor: 'text-brand-500',   title: 'Browse Raffles',   sub: 'Enter active draws' },
            { href: '/dashboard/referrals', icon: Users,        color: 'bg-purple-500/10',  iconColor: 'text-purple-400',  title: 'Invite Friends',   sub: 'Earn 100 pts per referral' },
            { href: '/dashboard/profile',   icon: CheckCircle2, color: 'bg-emerald-500/10', iconColor: 'text-emerald-400', title: 'Complete Profile', sub: 'Add phone & avatar' },
          ].map(({ href, icon: Icon, color, iconColor, title, sub }) => (
            <Link key={href} href={href} className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-5 flex items-center gap-4 hover:border-brand-500/40 transition-colors group">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${iconColor}`} />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{title}</p>
                <p className="text-[#888888] text-xs">{sub}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#555555] group-hover:text-brand-500 ml-auto transition-colors" />
            </Link>
          ))}
        </div>
      </div>

      {/* Account info */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-4 md:p-6">
        <h2 className="text-sm md:text-lg font-bold text-white mb-3 md:mb-4">Account <span className="hidden md:inline">Details</span></h2>
        <div className="divide-y divide-[#2d2d2d] md:grid md:grid-cols-2 md:gap-4 md:divide-y-0">
          {[
            ['Name',          user?.name],
            ['Email',         user?.email],
            ['Role',          user?.role],
            ['Member Since',  user?.createdAt ? formatDate(user.createdAt) : '—'],
            ['Referral Code', user?.referralCode],
            ['Email Status',  user?.isEmailVerified ? '✅ Verified' : '⚠️ Unverified'],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-2.5 md:border-b md:border-[#2d2d2d]">
              <span className="text-[#888888] text-sm">{label}</span>
              <span className="text-white text-sm font-medium truncate max-w-[55%] text-right">{value ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {showTour && <UserTour />}
    </div>
  );
}
