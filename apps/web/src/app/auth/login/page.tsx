'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';

type Tab = 'phone' | 'email';
type PhoneStep = 'phone' | 'otp' | 'pin';

declare global { interface Window { recaptchaVerifier?: import('firebase/auth').RecaptchaVerifier; } }

function LoginForm() {
  const { login, phoneLogin } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') ?? '/dashboard';

  const [tab, setTab] = useState<Tab>('phone');

  // Email+password state
  const [emailForm, setEmailForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);

  // Phone+PIN state
  const [phoneStep, setPhoneStep] = useState<PhoneStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [pin, setPin] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function normalizePhone(raw: string) {
    const d = raw.replace(/\D/g, '');
    if (d.startsWith('63') && d.length === 12) return `+${d}`;
    if (d.startsWith('0') && d.length === 11) return `+63${d.slice(1)}`;
    if (d.length === 10) return `+63${d}`;
    return raw.startsWith('+') ? raw : `+${d}`;
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const e164 = normalizePhone(phone);

      // Check if phone is already verified — skip OTP + Firebase entirely if so
      const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
      const checkRes = await fetch(`${BASE}/auth/phone/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: e164 }),
      });
      const check = checkRes.ok
        ? await checkRes.json() as { requiresOtp: boolean; hasPin: boolean }
        : { requiresOtp: true, hasPin: false };
      if (!check.requiresOtp) {
        setPhoneStep('pin');
        setLoading(false);
        return;
      }

      // Only reach here for first-time / unverified phones — lazy-init Firebase
      const { RecaptchaVerifier, signInWithPhoneNumber } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');
      if (!auth) throw new Error('Firebase is not configured. Contact the administrator.');

      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
      }
      const result = await signInWithPhoneNumber(auth, e164, window.recaptchaVerifier);
      setConfirmationResult(result);
      setPhoneStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
      // Reset verifier so next attempt gets a fresh one
      try { (window as any).recaptchaVerifier?.clear(); } catch { /* ignore */ }
      (window as any).recaptchaVerifier = undefined;
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cred = await confirmationResult!.confirm(otp);
      const idToken = await cred.user.getIdToken();
      // Try PIN login path — if user has no PIN, they need to set one
      // We store idToken temporarily and move to PIN step
      sessionStorage.setItem('_phone_id_token', idToken);
      setPhoneStep('pin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handlePinLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const e164 = normalizePhone(phone);
      const data = await authApi.pinLogin(e164, pin);
      phoneLogin(data);
      router.push(data.user.role === 'ADMIN' || data.user.role === 'SUB_ADMIN' ? '/admin' : from);
    } catch {
      // PIN login failed — maybe new user, use OTP flow to register/login
      try {
        const idToken = sessionStorage.getItem('_phone_id_token');
        if (!idToken) throw new Error('Session expired — please resend OTP');
        const data = await authApi.verifyPhoneOtp(idToken, '', undefined);
        phoneLogin(data);
        sessionStorage.removeItem('_phone_id_token');
        if (data.isNew) {
          router.push('/auth/set-pin');
        } else {
          router.push(data.user.role === 'ADMIN' || data.user.role === 'SUB_ADMIN' ? '/admin' : from);
        }
      } catch (err2: unknown) {
        setError(err2 instanceof Error ? err2.message : 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(emailForm.email, emailForm.password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center">
      <div id="recaptcha-container" />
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

        <div className="flex-1 flex flex-col px-5 pb-8 pt-6">
          <div className="mb-6">
            <h1 className="text-3xl font-black text-slate-900 mb-1.5">Welcome back 👋</h1>
            <p className="text-slate-500 text-base">Sign in to your MyLuckyWheels account</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-slate-100 rounded-2xl p-1 mb-6">
            {(['phone', 'email'] as Tab[]).map((t) => (
              <button key={t} onClick={() => { setTab(t); setError(''); setPhoneStep('phone'); }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === t ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
                {t === 'phone' ? '📱 Phone + PIN' : '✉️ Email'}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">{error}</div>
          )}

          {/* Phone + PIN flow */}
          {tab === 'phone' && (
            <>
              {phoneStep === 'phone' && (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-slate-700 text-sm font-semibold mb-2">Mobile number</label>
                    <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)}
                      placeholder="09171234567" className={inp} />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                    {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Send OTP <ArrowRight className="w-5 h-5" /></>}
                  </button>
                </form>
              )}

              {phoneStep === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <p className="text-sm text-slate-500">OTP sent to <span className="font-semibold text-slate-700">{phone}</span></p>
                  <div>
                    <label className="block text-slate-700 text-sm font-semibold mb-2">6-digit OTP</label>
                    <input type="text" inputMode="numeric" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456" className={`${inp} tracking-widest text-center text-xl`} />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                    {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Verify <ArrowRight className="w-5 h-5" /></>}
                  </button>
                  <button type="button" onClick={() => setPhoneStep('phone')} className="w-full text-sm text-slate-500 hover:text-slate-700 py-2">← Change number</button>
                </form>
              )}

              {phoneStep === 'pin' && (
                <form onSubmit={handlePinLogin} className="space-y-4">
                  <div>
                    <label className="block text-slate-700 text-sm font-semibold mb-2">4-digit PIN</label>
                    <input type="password" inputMode="numeric" maxLength={4} required value={pin} onChange={(e) => setPin(e.target.value)}
                      placeholder="••••" className={`${inp} tracking-widest text-center text-2xl`} />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                    {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Sign In <ArrowRight className="w-5 h-5" /></>}
                  </button>
                  <Link href="/auth/reset-pin" className="block text-center text-sm text-brand-600 font-semibold hover:text-brand-700 py-1">Forgot PIN?</Link>
                </form>
              )}
            </>
          )}

          {/* Email + password flow */}
          {tab === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-slate-700 text-sm font-semibold mb-2">Email address</label>
                <input type="email" required autoComplete="email" value={emailForm.email}
                  onChange={(e) => setEmailForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com" className={inp} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-slate-700 text-sm font-semibold">Password</label>
                  <Link href="/auth/forgot-password" className="text-brand-600 text-xs font-semibold hover:text-brand-700">Forgot?</Link>
                </div>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                    value={emailForm.password} onChange={(e) => setEmailForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••" className={`${inp} pr-12`} />
                  <button type="button" onClick={() => setShowPw((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="pt-2">
                <button type="submit" disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                  {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Sign In <ArrowRight className="w-5 h-5" /></>}
                </button>
              </div>
            </form>
          )}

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
