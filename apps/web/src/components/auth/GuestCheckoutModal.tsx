'use client';
import { useState } from 'react';
import { X, ArrowRight, Ticket, LogIn } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
  raffleTitle?: string;
}

export function GuestCheckoutModal({ onClose, onSuccess, raffleTitle }: Props) {
  const { guestLogin } = useAuth();
  const [tab, setTab]     = useState<'guest' | 'login'>('guest');
  const [name, setName]   = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const inp = 'w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-4 text-white text-base placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-[#f97316]/50 focus:border-[#f97316]/40 transition-all';

  async function handleGuest(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await guestLogin(name.trim(), email.trim());
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed';
      if (msg.toLowerCase().includes('already exists')) {
        setError('An account with this email exists. Please sign in.');
        setTab('login');
      } else {
        setError(msg);
      }
    } finally { setLoading(false); }
  }

  const fromPath = typeof window !== 'undefined' ? window.location.pathname : '/';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-[#111] border border-white/10 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl">

        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea6c0a] flex items-center justify-center flex-shrink-0">
              <Ticket className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-sm">Continue to Checkout</p>
              {raffleTitle && <p className="text-gray-500 text-xs truncate">{raffleTitle}</p>}
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-600 active:bg-white/5 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 mx-5 mt-4 bg-black/30 border border-white/8 p-1 rounded-2xl">
          <button onClick={() => setTab('guest')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all touch-manipulation ${
              tab === 'guest' ? 'bg-[#f97316] text-white shadow' : 'text-gray-500 active:text-gray-300'
            }`}>
            ⚡ Guest Checkout
          </button>
          <button onClick={() => setTab('login')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all touch-manipulation ${
              tab === 'login' ? 'bg-white/10 text-white shadow' : 'text-gray-500 active:text-gray-300'
            }`}>
            Sign In
          </button>
        </div>

        <div className="px-5 pb-6 pt-4 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-3 text-red-400 text-sm">{error}</div>
          )}

          {tab === 'guest' && (
            <>
              <div className="bg-[#f97316]/8 border border-[#f97316]/15 rounded-2xl px-4 py-3">
                <p className="text-[#f97316] font-bold text-sm">⚡ No account needed</p>
                <p className="text-gray-500 text-xs mt-0.5">Just your name and email — buy tickets instantly. Set a password anytime later.</p>
              </div>
              <form onSubmit={handleGuest} className="space-y-3">
                <input required type="text" placeholder="Your full name"
                  value={name} onChange={(e) => setName(e.target.value)} className={inp} autoFocus />
                <input required type="email" placeholder="Email address"
                  value={email} onChange={(e) => setEmail(e.target.value)} className={inp} />
                <button type="submit" disabled={loading || !name || !email}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-black text-base shadow-[0_4px_20px_rgba(249,115,22,0.35)] active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[56px]">
                  {loading
                    ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><ArrowRight className="w-5 h-5" /> Continue to Payment</>}
                </button>
              </form>
              <p className="text-center text-gray-600 text-xs">
                Already have an account?{' '}
                <button onClick={() => setTab('login')} className="text-[#f97316] font-semibold">Sign in</button>
              </p>
            </>
          )}

          {tab === 'login' && (
            <div className="space-y-3">
              <p className="text-gray-400 text-sm text-center">Sign in to your BYS account to continue.</p>
              <Link href={`/auth/login?from=${encodeURIComponent(fromPath)}`}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-white/10 border border-white/15 text-white font-bold active:bg-white/15 active:scale-[0.98] transition-all touch-manipulation min-h-[56px]">
                <LogIn className="w-5 h-5" /> Sign In to My Account
              </Link>
              <Link href="/auth/register"
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-bold shadow-[0_4px_20px_rgba(249,115,22,0.3)] active:scale-[0.98] transition-all touch-manipulation min-h-[56px]">
                Create Full Account
              </Link>
              <p className="text-center text-gray-600 text-xs">
                Just browsing?{' '}
                <button onClick={() => setTab('guest')} className="text-[#f97316] font-semibold">Continue as guest</button>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
