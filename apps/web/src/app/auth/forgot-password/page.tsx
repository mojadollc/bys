'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { authApi } from '@/lib/auth/api';

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center md:py-8">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-10 pb-4 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="BYS" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
          <Link href="/auth/login" className="text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl px-4 py-2 hover:bg-slate-50 transition-colors">
            Sign In
          </Link>
        </div>

        <div className="flex-1 flex flex-col px-5 pb-10 pt-8">
          {sent ? (
            <div className="flex flex-col items-center text-center pt-4">
              <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">Check your email</h2>
              <p className="text-slate-500 text-sm mb-2">
                If an account exists for
              </p>
              <p className="text-slate-900 font-semibold mb-4">{email}</p>
              <p className="text-slate-500 text-sm mb-8">
                we&apos;ve sent a password reset link. It expires in 1 hour.
              </p>
              <Link
                href="/auth/login"
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all min-h-[56px]"
              >
                Back to Login
              </Link>
              <button
                onClick={() => { setSent(false); setEmail(''); }}
                className="mt-4 text-sm text-brand-600 font-semibold hover:text-brand-700"
              >
                Try a different email
              </button>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-5">
                  <Mail className="w-7 h-7 text-brand-500" />
                </div>
                <h1 className="text-3xl font-black text-slate-900 mb-1.5">Forgot password?</h1>
                <p className="text-slate-500 text-base">Enter your email and we&apos;ll send you a reset link.</p>
              </div>

              {error && (
                <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-slate-700 text-sm font-semibold mb-2">Email address</label>
                  <input
                    type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inp}
                  />
                </div>
                <button
                  type="submit" disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
                >
                  {loading
                    ? <Loader2 className="w-5 h-5 animate-spin" />
                    : <><ArrowRight className="w-4 h-4" /> Send Reset Link</>}
                </button>
              </form>

              <div className="pt-7 text-center">
                <p className="text-slate-500 text-sm">
                  Remember your password?{' '}
                  <Link href="/auth/login" className="text-brand-600 font-bold hover:text-brand-700">Sign in</Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
