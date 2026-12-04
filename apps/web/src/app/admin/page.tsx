'use client';
import { useEffect, useState } from 'react';
import { Users, ShoppingBag, DollarSign, AlertTriangle, TrendingUp, Loader2 } from 'lucide-react';
import { adminApi, type AdminStats } from '@/lib/auth/admin-api';

const STATUS_COLOR: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DRAFT: 'bg-slate-100 text-slate-600 ring-slate-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  COMPLETED: 'bg-blue-50 text-blue-700 ring-blue-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
  FAILED: 'bg-red-50 text-red-700 ring-red-200',
  REFUNDED: 'bg-purple-50 text-purple-700 ring-purple-200',
  DRAWING: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
};

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats().then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const cards = stats ? [
    { icon: Users,         label: 'Total Users',      value: stats.users,                               change: 'All time', color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { icon: ShoppingBag,   label: 'Total Orders',     value: stats.orders,                              change: 'All time', color: 'text-violet-600', bg: 'bg-violet-50' },
    { icon: DollarSign,    label: 'Revenue',          value: `₱${(stats.revenueCents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`, change: 'PHP', color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { icon: AlertTriangle, label: 'Open Fraud Flags', value: stats.openFraudFlags,                      change: 'Pending review', color: 'text-red-600', bg: 'bg-red-50' },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white">Overview</h1>
          <p className="text-sm text-gray-500 mt-0.5">Platform health and key metrics</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          Live
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
        </div>
      ) : (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {cards.map(({ icon: Icon, label, value, change, color, bg }) => (
              <div key={label} className="bg-gray-800 border border-gray-700 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-gray-400 leading-tight">{label}</p>
                  <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                </div>
                <p className="text-xl font-black text-white">{value}</p>
                <p className="text-xs text-gray-600 mt-0.5">{change}</p>
              </div>
            ))}
          </div>

          {/* Status tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Orders by Status</h2>
              </div>
              <div className="divide-y divide-gray-700/50">
                {Object.entries(stats?.ordersByStatus ?? {}).map(([s, n]) => (
                  <div key={s} className="flex items-center justify-between px-4 py-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 ${STATUS_COLOR[s] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{s}</span>
                    <span className="text-sm font-bold text-white">{n as number}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Raffles by Status</h2>
              </div>
              <div className="divide-y divide-gray-700/50">
                {Object.entries(stats?.rafflesByStatus ?? {}).map(([s, n]) => (
                  <div key={s} className="flex items-center justify-between px-4 py-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 ${STATUS_COLOR[s] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{s}</span>
                    <span className="text-sm font-bold text-white">{n as number}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
