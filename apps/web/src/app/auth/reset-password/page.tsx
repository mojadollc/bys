'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, EyeOff, ArrowRight, CheckCircle2, Loader2, KeyRound } from 'lucide-react';
import { authApi } from '@/lib/auth/api';

function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token  = params.get('token') ?? '';

  const [form, setForm]       = useState({ password: '', confirm: '' });
  const [showPw, setShowPw]   = useState(false);
  const [showCf, setShowCf]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword(token, form.password);
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center md:py-8">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">

        {/* Header */}
        <div className="flex items-center px-5 pt-10 pb-4 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="BYS" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col px-5 pb-10 pt-8">
          {done ? (
            <div className="flex flex-col items-center text-center pt-4">
              <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">Password Reset!</h2>
              <p className="text-slate-500 text-sm mb-8">Your password has been updated. Redirecting to login…</p>
              <Link
                href="/auth/login"
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all min-h-[56px]"
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-5">
                  <KeyRound className="w-7 h-7 text-brand-500" />
                </div>
                <h1 className="text-3xl font-black text-slate-900 mb-1.5">Set new password</h1>
                <p className="text-slate-500 text-base">Choose a strong password for your account.</p>
              </div>

              {!token && (
                <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
                  Invalid or missing reset link. Please request a new one.
                </div>
              )}

              {error && (
                <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-slate-700 text-sm font-semibold mb-2">New Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'} required minLength={8}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Min. 8 characters"
                      className={`${inp} pr-12`}
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 text-sm font-semibold mb-2">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showCf ? 'text' : 'password'} required
                      value={form.confirm}
                      onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
                      placeholder="Repeat password"
                      className={`${inp} pr-12`}
                    />
                    <button type="button" onClick={() => setShowCf((v) => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showCf ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit" disabled={loading || !token}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
                >
                  {loading
                    ? <Loader2 className="w-5 h-5 animate-spin" />
                    : <><ArrowRight className="w-4 h-4" /> Reset Password</>}
                </button>
              </form>

              <div className="pt-7 text-center">
                <p className="text-slate-500 text-sm">
                  <Link href="/auth/forgot-password" className="text-brand-600 font-bold hover:text-brand-700">
                    Request a new reset link
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
