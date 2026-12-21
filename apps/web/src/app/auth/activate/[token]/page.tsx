'use client';

import { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Eye, EyeOff, CheckCircle2, Ticket } from 'lucide-react';
import { authApi } from '@/lib/auth/api';

export default function ActivatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }

    setLoading(true);
    setError('');
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid or expired activation link');
    } finally {
      setLoading(false);
    }
  }

  if (done) return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
      <div className="text-center">
        <CheckCircle2 size={64} className="text-emerald-400 mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Account Activated! 🎉</h1>
        <p className="text-[#666]">Redirecting to sign in…</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col md:items-center md:justify-center px-4 text-white">
      <div className="w-full md:max-w-md md:bg-[#111] md:border md:border-[#2a2a2a] md:rounded-3xl md:shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex items-center px-5 pt-12 pb-6 md:pt-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea6c0a] flex items-center justify-center shadow-[0_4px_12px_rgba(249,115,22,0.4)]">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black text-white">MyLuckyWheels<span className="text-[#f97316]">.</span></span>
          </Link>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col px-5 pb-8">
          <div className="mb-8">
            <h1 className="text-3xl font-black text-white mb-1.5">Set Your Password</h1>
            <p className="text-[#666] text-base">Create a password to access your tickets and watch live draws</p>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[#aaa] text-sm font-medium mb-2">New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#444]" />
                <input
                  type={show ? 'text' : 'password'}
                  required value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full bg-[#161616] border border-[#2a2a2a] rounded-2xl pl-11 pr-12 py-4 text-white placeholder-[#444] focus:outline-none focus:border-[#f97316]/60 focus:ring-2 focus:ring-[#f97316]/15 transition-all"
                />
                <button type="button" onClick={() => setShow(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#aaa] transition-colors">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[#aaa] text-sm font-medium mb-2">Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#444]" />
                <input
                  type={show ? 'text' : 'password'}
                  required value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Repeat your password"
                  className="w-full bg-[#161616] border border-[#2a2a2a] rounded-2xl pl-11 py-4 text-white placeholder-[#444] focus:outline-none focus:border-[#f97316]/60 focus:ring-2 focus:ring-[#f97316]/15 transition-all"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-black text-base shadow-[0_4px_20px_rgba(249,115,22,0.4)] active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : 'Activate Account & View Tickets'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
