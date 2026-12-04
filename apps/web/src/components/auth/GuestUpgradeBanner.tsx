'use client';
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function GuestUpgradeBanner() {
  const { user, upgradeGuest, refreshUser } = useAuth();
  const [open, setOpen]       = useState(false);
  const [pw, setPw]           = useState('');
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(false);

  if (!user?.isGuest) return null;

  async function handleUpgrade(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { setError('Password must be at least 8 characters'); return; }
    setError(''); setLoading(true);
    try {
      await upgradeGuest(pw);
      await refreshUser();
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally { setLoading(false); }
  }

  if (done) {
    return (
      <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-4 py-4">
        <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
        <div>
          <p className="text-emerald-400 font-bold text-sm">Account secured! 🎉</p>
          <p className="text-emerald-400/60 text-xs">+50 bonus points added. Sign in anytime with your email and password.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-700 border border-dark-500 rounded-2xl overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3.5">
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-semibold">Want to save your account?</p>
          <p className="text-dark-200 text-xs mt-0.5">
            Set a password to sign in anytime and earn +50 bonus points — completely optional.
          </p>
        </div>
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex-shrink-0 text-xs font-bold text-[#f97316] bg-[#f97316]/10 border border-[#f97316]/20 px-3 py-2 rounded-xl active:bg-[#f97316]/20 touch-manipulation whitespace-nowrap"
        >
          {open ? 'Cancel' : 'Set password'}
        </button>
      </div>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-dark-600 pt-3">
          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}
          <form onSubmit={handleUpgrade} className="space-y-3">
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="Choose a password (min. 8 chars)"
                value={pw} onChange={(e) => setPw(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-[#f97316]/40 pr-12"
              />
              <button type="button" onClick={() => setShowPw((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 touch-manipulation">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit" disabled={loading || pw.length < 8}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-bold text-sm active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[52px] shadow-lg shadow-[#f97316]/20"
            >
              {loading
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><ArrowRight className="w-4 h-4" /> Save Account — Get +50 pts</>}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
