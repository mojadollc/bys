'use client';
import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, Ticket } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function LoginForm() {
  const { login, user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') ?? '/dashboard';

  const [form, setForm]       = useState({ email: '', password: '' });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (user) router.push(user.role === 'ADMIN' || user.role === 'SUB_ADMIN' ? '/admin' : from);
  }, [user, router, from]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col md:items-center md:justify-center">
      <div className="w-full md:max-w-md md:bg-[#111] md:border md:border-[#2a2a2a] md:rounded-3xl md:shadow-2xl flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-12 pb-6 md:pt-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea6c0a] flex items-center justify-center shadow-[0_4px_12px_rgba(249,115,22,0.4)]">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black text-white">BYS<span className="text-[#f97316]">.</span></span>
        </Link>
        <Link href="/auth/register" className="text-sm font-semibold text-[#f97316] border border-[#f97316]/30 rounded-xl px-4 py-2 bg-[#f97316]/10">
          Register
        </Link>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-5 pb-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white mb-1.5">Welcome back 👋</h1>
          <p className="text-[#666] text-base">Sign in to your BYS account</p>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">Email address</label>
            <input
              type="email" required autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="you@example.com"
              className="w-full bg-[#161616] border border-[#2a2a2a] rounded-2xl px-4 py-4 text-white text-base placeholder-[#444] focus:outline-none focus:border-[#f97316]/60 focus:ring-2 focus:ring-[#f97316]/15 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[#aaa] text-sm font-medium">Password</label>
              <Link href="/auth/forgot-password" className="text-[#f97316] text-xs font-semibold">Forgot?</Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                className="w-full bg-[#161616] border border-[#2a2a2a] rounded-2xl px-4 py-4 text-white text-base placeholder-[#444] focus:outline-none focus:border-[#f97316]/60 focus:ring-2 focus:ring-[#f97316]/15 transition-all pr-12"
              />
              <button type="button" onClick={() => setShowPw((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#aaa] transition-colors">
                {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-black text-base shadow-[0_4px_20px_rgba(249,115,22,0.4)] active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <> Sign In <ArrowRight className="w-5 h-5" /> </>
              )}
            </button>
          </div>
        </form>

        <div className="py-8 text-center">
          <p className="text-[#555] text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/auth/register" className="text-[#f97316] font-bold">Create one free</Link>
          </p>
        </div>
      </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
