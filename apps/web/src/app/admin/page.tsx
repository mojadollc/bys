'use client';
import { useEffect, useState } from 'react';
import { Users, ShoppingBag, DollarSign, AlertTriangle, Loader2 } from 'lucide-react';
import { adminApi, type AdminStats } from '@/lib/auth/admin-api';

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats().then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const cards = stats ? [
    { icon: Users,         label: 'Total Users',      value: stats.users,                          color: 'text-blue-400' },
    { icon: ShoppingBag,   label: 'Total Orders',     value: stats.orders,                         color: 'text-brand-500' },
    { icon: DollarSign,    label: 'Revenue (SGD)',    value: `$${(stats.revenueCents / 100).toFixed(2)}`, color: 'text-emerald-400' },
    { icon: AlertTriangle, label: 'Open Fraud Flags', value: stats.openFraudFlags,                 color: 'text-red-400' },
  ] : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white mb-1">Admin Overview</h1>
        <p className="text-dark-100">Platform health at a glance.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="card p-5">
                <Icon className={`w-6 h-6 ${color} mb-3`} />
                <p className="text-3xl font-black text-white mb-1">{value}</p>
                <p className="text-dark-200 text-xs">{label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="text-white font-bold mb-4">Orders by Status</h2>
              {Object.entries(stats?.ordersByStatus ?? {}).map(([s, n]) => (
                <div key={s} className="flex justify-between py-1.5 border-b border-dark-600 last:border-0 text-sm">
                  <span className="text-dark-100">{s}</span>
                  <span className="text-white font-semibold">{n as number}</span>
                </div>
              ))}
            </div>
            <div className="card p-5">
              <h2 className="text-white font-bold mb-4">Raffles by Status</h2>
              {Object.entries(stats?.rafflesByStatus ?? {}).map(([s, n]) => (
                <div key={s} className="flex justify-between py-1.5 border-b border-dark-600 last:border-0 text-sm">
                  <span className="text-dark-100">{s}</span>
                  <span className="text-white font-semibold">{n as number}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
