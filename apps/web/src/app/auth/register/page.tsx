'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, Ticket, CheckCircle2, Star } from 'lucide-react';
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
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-5 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-black text-white mb-2">You&apos;re in! 🎉</h2>
        <p className="text-[#888] text-base mb-1">Welcome to BYS.</p>
        <p className="text-[#f97316] font-bold text-sm">+50 welcome points added to your account</p>
        <p className="text-[#555] text-xs mt-4">Redirecting to your dashboard…</p>
      </div>
    );
  }

  const inputCls = "w-full bg-[#161616] border border-[#2a2a2a] rounded-2xl px-4 py-4 text-white text-base placeholder-[#444] focus:outline-none focus:border-[#f97316]/60 focus:ring-2 focus:ring-[#f97316]/15 transition-all";

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col md:items-center md:justify-center md:py-8">
      <div className="w-full md:max-w-md md:bg-[#111] md:border md:border-[#2a2a2a] md:rounded-3xl md:shadow-2xl flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-12 pb-4 md:pt-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea6c0a] flex items-center justify-center shadow-[0_4px_12px_rgba(249,115,22,0.4)]">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black text-white">BYS<span className="text-[#f97316]">.</span></span>
        </Link>
        <Link href="/auth/login" className="text-sm font-semibold text-[#888] border border-[#2a2a2a] rounded-xl px-4 py-2">
          Sign In
        </Link>
      </div>

      {/* Guest checkout shortcut */}
      <div className="mx-5 mb-4 bg-[#161616] border border-[#2a2a2a] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white text-sm font-bold">Just want to buy tickets?</p>
          <p className="text-[#555] text-xs mt-0.5">No account needed — enter your name and email at checkout.</p>
        </div>
        <a href="/raffles" className="flex-shrink-0 text-xs font-black text-[#f97316] bg-[#f97316]/10 border border-[#f97316]/20 px-3 py-2 rounded-xl whitespace-nowrap">
          Browse Raffles →
        </a>
      </div>

      {/* Social proof strip */}
      <div className="mx-5 mb-5 flex items-center gap-2 bg-[#f97316]/8 border border-[#f97316]/15 rounded-2xl px-4 py-3">
        <div className="flex -space-x-2 flex-shrink-0">
          {['A','B','C'].map((l) => (
            <div key={l} className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f97316] to-[#ea6c0a] border-2 border-[#0a0a0a] flex items-center justify-center text-white text-[10px] font-black">{l}</div>
          ))}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-xs font-semibold">180,000+ members</p>
          <div className="flex items-center gap-0.5 mt-0.5">
            {[...Array(5)].map((_, i) => <Star key={i} className="w-2.5 h-2.5 text-[#f97316] fill-[#f97316]" />)}
            <span className="text-[#888] text-[10px] ml-1">Trusted platform</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-5 pb-8">
        <div className="mb-6">
          <h1 className="text-3xl font-black text-white mb-1.5">Create account</h1>
          <p className="text-[#666] text-base">Start winning today — it&apos;s free</p>
        </div>

        {error && (
          <div className="mb-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">Full Name</label>
            <input type="text" required value={form.name} onChange={set('name')} placeholder="Your full name" className={inputCls} />
          </div>
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">Email address</label>
            <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" className={inputCls} />
          </div>
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'} required minLength={8}
                value={form.password} onChange={set('password')} placeholder="Min. 8 characters"
                className={`${inputCls} pr-12`}
              />
              <button type="button" onClick={() => setShowPw((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#aaa] transition-colors">
                {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">Confirm Password</label>
            <input type="password" required value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password" className={inputCls} />
          </div>
          <div>
            <label className="block text-[#aaa] text-sm font-medium mb-2">
              Referral Code <span className="text-[#555] font-normal">(optional)</span>
            </label>
            <input type="text" value={form.referralCode} onChange={set('referralCode')} placeholder="Enter referral code" className={inputCls} />
          </div>

          <div className="pt-1">
            <button
              type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-black text-base shadow-[0_4px_20px_rgba(249,115,22,0.4)] active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <> Create Account <ArrowRight className="w-5 h-5" /> </>
              )}
            </button>
          </div>

          <p className="text-center text-[#444] text-xs pt-1">
            By registering you agree to our{' '}
            <Link href="/terms" className="text-[#f97316]/80 hover:underline">Terms</Link> &amp;{' '}
            <Link href="/privacy" className="text-[#f97316]/80 hover:underline">Privacy Policy</Link>
          </p>
        </form>

        <div className="py-8 text-center">
          <p className="text-[#555] text-sm">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-[#f97316] font-bold">Sign in</Link>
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
