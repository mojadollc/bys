'use client';
import { useEffect, useState } from 'react';
import { Users, Copy, CheckCircle2, Loader2, QrCode, ExternalLink } from 'lucide-react';
import { authApi, type ReferralData, type ReferralLink } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

export default function ReferralsPage() {
  const [data, setData]               = useState<ReferralData | null>(null);
  const [link, setLink]               = useState<ReferralLink | null>(null);
  const [loading, setLoading]         = useState(true);
  const [linkLoading, setLinkLoading] = useState(false);
  const [copied, setCopied]           = useState(false);
  const [showQr, setShowQr]           = useState(false);

  useEffect(() => {
    authApi.getMyReferrals()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function loadLink() {
    if (link) { setShowQr(true); return; }
    setLinkLoading(true);
    try { setLink(await authApi.getMyReferralLink()); setShowQr(true); }
    catch { /* silent */ }
    finally { setLinkLoading(false); }
  }

  const referralUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/register?ref=${data?.referralCode ?? ''}`
    : '';

  async function copyLink() {
    await navigator.clipboard.writeText(link?.url ?? referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-white mb-1">My Referrals</h1>
        <p className="text-[#888888] text-sm">Invite friends and earn 100 reward points for each one who joins.</p>
      </div>

      {/* Referral link card */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-6">
        <h2 className="text-lg font-bold text-white mb-4">Your Referral Link</h2>
        <div className="flex gap-3">
          <input
            readOnly value={loading ? 'Loading…' : (link?.url ?? referralUrl)}
            className="flex-1 px-4 py-3 rounded-xl bg-[#111111] border border-[#3d3d3d] text-brand-400 font-mono text-sm focus:outline-none focus:border-brand-500"
          />
          <button onClick={copyLink} className="btn-secondary px-4 flex-shrink-0 flex items-center gap-2">
            {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={loadLink} disabled={linkLoading} className="btn-secondary px-4 flex-shrink-0 flex items-center gap-2">
            {linkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
            QR
          </button>
        </div>
        <p className="text-[#888888] text-xs mt-2">Share this link. When someone registers using it, you earn 100 points.</p>

        {showQr && link && (
          <div className="mt-4 flex flex-col items-center gap-3 p-4 bg-[#111111] rounded-xl border border-[#3d3d3d]">
            <img src={link.qrDataUrl} alt="Referral QR code" className="w-40 h-40 rounded-lg" />
            <div className="text-center">
              <p className="text-white text-sm font-semibold">Scan to register with your referral</p>
              <p className="text-[#888888] text-xs mt-1">{link.clicks} clicks · {link.conversions} conversions</p>
            </div>
            <a href={link.url} target="_blank" rel="noopener noreferrer"
              className="text-brand-400 hover:text-brand-300 text-xs flex items-center gap-1">
              Open link <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-5 text-center">
          <p className="text-4xl font-black text-white mb-1">{loading ? '—' : (data?.referrals.length ?? 0)}</p>
          <p className="text-[#888888] text-sm">Total Referrals</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-5 text-center">
          <p className="text-4xl font-black text-brand-400 mb-1">{loading ? '—' : (data?.totalPoints ?? 0)}</p>
          <p className="text-[#888888] text-sm">Total Points Earned</p>
        </div>
      </div>

      {/* Referral list */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">People You&apos;ve Referred</h2>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-brand-500 animate-spin" /></div>
        ) : !data?.referrals.length ? (
          <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-10 text-center">
            <Users className="w-10 h-10 text-[#3d3d3d] mx-auto mb-3" />
            <p className="text-[#888888]">No referrals yet. Share your link to get started!</p>
          </div>
        ) : (
          <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2d2d2d] text-[#888888] text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Name</th>
                  <th className="text-left px-5 py-3">Email</th>
                  <th className="text-left px-5 py-3">Joined</th>
                  <th className="text-left px-5 py-3">Points</th>
                </tr>
              </thead>
              <tbody>
                {data.referrals.map((r) => (
                  <tr key={r.id} className="border-b border-[#2d2d2d] last:border-0 hover:bg-white/5 transition-colors">
                    <td className="px-5 py-4 text-white font-medium">{r.referred.name}</td>
                    <td className="px-5 py-4 text-[#888888]">{r.referred.email}</td>
                    <td className="px-5 py-4 text-[#888888]">{formatDate(r.referred.createdAt)}</td>
                    <td className="px-5 py-4 text-emerald-400 font-bold">+100</td>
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
