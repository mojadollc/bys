'use client';
import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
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

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-10 pb-6 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="MyLuckyWheels" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
          <Link href="/auth/register" className="text-sm font-semibold text-brand-600 border border-brand-200 rounded-xl px-4 py-2 bg-brand-50 hover:bg-brand-100 transition-colors">
            Register
          </Link>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col px-5 pb-8 pt-6">
          <div className="mb-7">
            <h1 className="text-3xl font-black text-slate-900 mb-1.5">Welcome back 👋</h1>
            <p className="text-slate-500 text-base">Sign in to your MyLuckyWheels account</p>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">Email address</label>
              <input
                type="email" required autoComplete="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className={inp}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-slate-700 text-sm font-semibold">Password</label>
                <Link href="/auth/forgot-password" className="text-brand-600 text-xs font-semibold hover:text-brand-700">Forgot?</Link>
              </div>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  className={`${inp} pr-12`}
                />
                <button type="button" onClick={() => setShowPw((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
              >
                {loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <> Sign In <ArrowRight className="w-5 h-5" /> </>}
              </button>
            </div>
          </form>

          <div className="py-8 text-center">
            <p className="text-slate-500 text-sm">
              Don&apos;t have an account?{' '}
              <Link href="/auth/register" className="text-brand-600 font-bold hover:text-brand-700">Create one free</Link>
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
