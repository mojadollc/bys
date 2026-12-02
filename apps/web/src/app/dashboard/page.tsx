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
    <div className="space-y-8">
      {/* Welcome */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black text-white mb-1">
            Welcome back, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-dark-100">Here's what's happening with your BYS account.</p>
        </div>
        <button
          onClick={() => { resetTour(USER_TOUR_KEY); setShowTour(true); }}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 border border-brand-500/20 rounded-lg transition-colors"
        >
          <PlayCircle className="w-3.5 h-3.5" /> Take the Tour
        </button>
      </div>

      {/* Email verification banner */}
      {user && !user.isEmailVerified && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm flex-1">Please verify your email address to unlock all features.</p>
          <Link href="/auth/verify-email" className="text-xs font-semibold underline">Verify now</Link>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ icon: Icon, label, value, href, color }) => (
          <Link key={label} href={href} className="card p-5 hover:border-brand-500/40 transition-colors group">
            <Icon className={`w-6 h-6 ${color} mb-3`} />
            <p className="text-3xl font-black text-white mb-1">{loading ? '—' : value}</p>
            <p className="text-dark-200 text-xs">{label}</p>
            <ArrowRight className="w-3.5 h-3.5 text-dark-400 group-hover:text-brand-500 mt-2 transition-colors" />
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/raffles" className="card p-5 flex items-center gap-4 hover:border-brand-500/40 transition-colors group">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
              <Ticket className="w-5 h-5 text-brand-500" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Browse Raffles</p>
              <p className="text-dark-200 text-xs">Enter active draws</p>
            </div>
            <ArrowRight className="w-4 h-4 text-dark-400 group-hover:text-brand-500 ml-auto transition-colors" />
          </Link>
          <Link href="/dashboard/referrals" className="card p-5 flex items-center gap-4 hover:border-brand-500/40 transition-colors group">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Invite Friends</p>
              <p className="text-dark-200 text-xs">Earn 100 pts per referral</p>
            </div>
            <ArrowRight className="w-4 h-4 text-dark-400 group-hover:text-brand-500 ml-auto transition-colors" />
          </Link>
          <Link href="/dashboard/profile" className="card p-5 flex items-center gap-4 hover:border-brand-500/40 transition-colors group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Complete Profile</p>
              <p className="text-dark-200 text-xs">Add phone & avatar</p>
            </div>
            <ArrowRight className="w-4 h-4 text-dark-400 group-hover:text-brand-500 ml-auto transition-colors" />
          </Link>
        </div>
      </div>

      {/* Account info */}
      <div className="card p-6">
        <h2 className="text-lg font-bold text-white mb-4">Account Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[
            ['Name',         user?.name],
            ['Email',        user?.email],
            ['Role',         user?.role],
            ['Member Since', user?.createdAt ? formatDate(user.createdAt) : '—'],
            ['Referral Code', user?.referralCode],
            ['Email Status', user?.isEmailVerified ? '✅ Verified' : '⚠️ Unverified'],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-2 border-b border-dark-600 last:border-0">
              <span className="text-dark-200">{label}</span>
              <span className="text-white font-medium">{value ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {showTour && <UserTour />}
    </div>
  );
}
