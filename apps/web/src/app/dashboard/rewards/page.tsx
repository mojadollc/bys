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
        <h1 className="text-3xl font-black text-white mb-1">My Rewards</h1>
        <p className="text-dark-100">Earn points through referrals, purchases, and promotions.</p>
      </div>

      {/* Points balance */}
      <div className="card p-8 text-center bg-gradient-to-br from-dark-800 to-dark-700">
        <Star className="w-10 h-10 text-brand-500 mx-auto mb-3" />
        <p className="text-6xl font-black text-white mb-2">{loading ? '—' : (summary?.totalPoints ?? 0)}</p>
        <p className="text-dark-200">Total Reward Points</p>
        <p className="text-dark-300 text-xs mt-2">Points can be redeemed for ticket discounts (coming soon)</p>
      </div>

      {/* Breakdown */}
      {summary && Object.keys(summary.byType).length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Points Breakdown</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Object.entries(summary.byType).map(([type, pts]) => (
              <div key={type} className="card p-4 text-center">
                <div className="text-2xl mb-2">{REWARD_ICONS[type] ?? '⭐'}</div>
                <p className="text-white font-bold text-xl">{pts}</p>
                <p className="text-dark-300 text-xs mt-1">{type.replace(/_/g, ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">Reward History</h2>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>
        ) : rewards.length === 0 ? (
          <div className="card p-10 text-center">
            <Gift className="w-10 h-10 text-dark-400 mx-auto mb-3" />
            <p className="text-dark-200">No rewards yet. Refer friends or purchase tickets to earn points!</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Type</th>
                  <th className="text-left px-5 py-3">Description</th>
                  <th className="text-left px-5 py-3">Points</th>
                  <th className="text-left px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map((r) => (
                  <tr key={r.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50">
                    <td className="px-5 py-4">
                      <span className="mr-2">{REWARD_ICONS[r.type] ?? '⭐'}</span>
                      <span className="text-dark-100 text-xs">{r.type.replace(/_/g, ' ')}</span>
                    </td>
                    <td className="px-5 py-4 text-white">{r.description}</td>
                    <td className="px-5 py-4 text-emerald-400 font-bold">+{r.points}</td>
                    <td className="px-5 py-4 text-dark-100">{formatDate(r.createdAt)}</td>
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
