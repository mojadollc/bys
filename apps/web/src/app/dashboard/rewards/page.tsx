'use client';
import { useEffect, useState } from 'react';
import { Gift, Star, Loader2 } from 'lucide-react';
import { authApi, type Reward, type RewardSummary } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

const REWARD_ICONS: Record<string, string> = {
  REFERRAL_BONUS: '👥', PURCHASE_BONUS: '🎟️', WELCOME_BONUS: '🎉', PROMO: '🎁',
};

export default function RewardsPage() {
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([authApi.getRewardSummary(), authApi.getMyRewards()])
      .then(([s, r]) => { setSummary(s); setRewards(r); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 mb-1">My Rewards</h1>
        <p className="text-slate-500 text-sm">Earn points through referrals, purchases, and promotions.</p>
      </div>

      {/* Points balance */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-orange-400 p-8 text-center shadow-lg">
        <Star className="w-10 h-10 text-white/80 mx-auto mb-3" />
        <p className="text-6xl font-black text-white mb-2">{loading ? '—' : (summary?.totalPoints ?? 0)}</p>
        <p className="text-white/80 font-semibold">Total Reward Points</p>
        <p className="text-white/60 text-xs mt-2">Points can be redeemed for ticket discounts (coming soon)</p>
      </div>

      {/* Breakdown */}
      {summary && Object.keys(summary.byType).length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Points Breakdown</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Object.entries(summary.byType).map(([type, pts]) => (
              <div key={type} className="card p-4 text-center">
                <div className="text-2xl mb-2">{REWARD_ICONS[type] ?? '⭐'}</div>
                <p className="text-slate-900 font-bold text-xl">{pts}</p>
                <p className="text-slate-500 text-xs mt-1">{type.replace(/_/g, ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Reward History</h2>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>
        ) : rewards.length === 0 ? (
          <div className="card p-10 text-center">
            <Gift className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No rewards yet. Refer friends or purchase tickets to earn points!</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Type</th>
                  <th className="text-left px-5 py-3">Description</th>
                  <th className="text-left px-5 py-3">Points</th>
                  <th className="text-left px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <span className="mr-2">{REWARD_ICONS[r.type] ?? '⭐'}</span>
                      <span className="text-slate-600 text-xs">{r.type.replace(/_/g, ' ')}</span>
                    </td>
                    <td className="px-5 py-4 text-slate-900">{r.description}</td>
                    <td className="px-5 py-4 text-emerald-600 font-bold">+{r.points}</td>
                    <td className="px-5 py-4 text-slate-500">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
