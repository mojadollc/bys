'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, CheckCircle2, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    referralCode: params.get('ref') ?? '',
  });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await register({ email: form.email, name: form.name, password: form.password, referralCode: form.referralCode || undefined });
      setSuccess(true);
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-5 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-500" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-2">You&apos;re in! 🎉</h2>
        <p className="text-slate-500 text-base mb-1">Welcome to MyLuckyWheels.</p>
        <p className="text-brand-600 font-bold text-sm">+50 welcome points added to your account</p>
        <p className="text-slate-400 text-xs mt-4">Redirecting to your dashboard…</p>
      </div>
    );
  }

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center md:py-8">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-10 pb-4 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="MyLuckyWheels" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
          <Link href="/auth/login" className="text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl px-4 py-2 hover:bg-slate-50 transition-colors">
            Sign In
          </Link>
        </div>

        {/* Guest checkout shortcut */}
        <div className="mx-5 mt-4 bg-brand-50 border border-brand-200 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-slate-900 text-sm font-bold">Just want to buy tickets?</p>
            <p className="text-slate-500 text-xs mt-0.5">No account needed — enter your name and email at checkout.</p>
          </div>
          <a href="/raffles" className="flex-shrink-0 text-xs font-black text-brand-600 bg-white border border-brand-200 px-3 py-2 rounded-xl whitespace-nowrap hover:bg-brand-50 transition-colors">
            Browse →
          </a>
        </div>

        {/* Social proof */}
        <div className="mx-5 mt-3 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
          <div className="flex -space-x-2 flex-shrink-0">
            {['A','B','C'].map((l) => (
              <div key={l} className="w-7 h-7 rounded-full bg-brand-gradient border-2 border-white flex items-center justify-center text-white text-[10px] font-black">{l}</div>
            ))}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-800 text-xs font-semibold">180,000+ members</p>
            <div className="flex items-center gap-0.5 mt-0.5">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-2.5 h-2.5 text-brand-500 fill-brand-500" />)}
              <span className="text-slate-400 text-[10px] ml-1">Trusted platform</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col px-5 pb-8 pt-5">
          <div className="mb-5">
            <h1 className="text-3xl font-black text-slate-900 mb-1.5">Create account</h1>
            <p className="text-slate-500 text-base">Start winning today — it&apos;s free</p>
          </div>

          {error && (
            <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">Full Name</label>
              <input type="text" required value={form.name} onChange={set('name')} placeholder="Your full name" className={inp} />
            </div>
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">Email address</label>
              <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" className={inp} />
            </div>
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} required minLength={8}
                  value={form.password} onChange={set('password')} placeholder="Min. 8 characters"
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
              <input type="password" required value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password" className={inp} />
            </div>
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">
                Referral Code <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input type="text" value={form.referralCode} onChange={set('referralCode')} placeholder="Enter referral code" className={inp} />
            </div>

            <div className="pt-1">
              <button
                type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
              >
                {loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <> Create Account <ArrowRight className="w-5 h-5" /> </>}
              </button>
            </div>

            <p className="text-center text-slate-400 text-xs pt-1">
              By registering you agree to our{' '}
              <Link href="/terms" className="text-brand-600 hover:underline">Terms</Link> &amp;{' '}
              <Link href="/privacy" className="text-brand-600 hover:underline">Privacy Policy</Link>
            </p>
          </form>

          <div className="py-7 text-center">
            <p className="text-slate-500 text-sm">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-brand-600 font-bold hover:text-brand-700">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense><RegisterForm /></Suspense>;
}
