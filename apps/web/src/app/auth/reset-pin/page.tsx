'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { authApi } from '@/lib/auth/api';

declare global { interface Window { recaptchaVerifier?: RecaptchaVerifier; } }

type Step = 'phone' | 'otp' | 'pin';

export default function ResetPinPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [idToken, setIdToken] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<Awaited<ReturnType<typeof signInWithPhoneNumber>> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
    }
  }, []);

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
      const result = await signInWithPhoneNumber(auth, normalizePhone(phone), window.recaptchaVerifier!);
      setConfirmationResult(result);
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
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
      setIdToken(await cred.user.getIdToken());
      setStep('pin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) { setError('PIN must be exactly 4 digits'); return; }
    if (newPin !== confirm) { setError('PINs do not match'); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.resetPin(idToken, newPin);
      router.push('/auth/login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reset PIN');
    } finally {
      setLoading(false);
    }
  }

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all';
  const inpCenter = `${inp} tracking-widest text-center text-xl`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center">
      <div id="recaptcha-container" />
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">
        <div className="flex items-center px-5 pt-10 pb-6 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="MyLuckyWheels" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col px-5 pb-8 pt-6">
          <div className="mb-7">
            <h1 className="text-3xl font-black text-slate-900 mb-1.5">Reset PIN 🔑</h1>
            <p className="text-slate-500 text-base">Verify your phone number to set a new PIN.</p>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">{error}</div>
          )}

          {step === 'phone' && (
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

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-sm text-slate-500">OTP sent to <span className="font-semibold text-slate-700">{phone}</span></p>
              <div>
                <label className="block text-slate-700 text-sm font-semibold mb-2">6-digit OTP</label>
                <input type="text" inputMode="numeric" maxLength={6} required value={otp}
                  onChange={(e) => setOtp(e.target.value)} placeholder="123456" className={inpCenter} />
              </div>
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Verify <ArrowRight className="w-5 h-5" /></>}
              </button>
              <button type="button" onClick={() => setStep('phone')} className="w-full text-sm text-slate-500 hover:text-slate-700 py-2">← Change number</button>
            </form>
          )}

          {step === 'pin' && (
            <form onSubmit={handleResetPin} className="space-y-4">
              <div>
                <label className="block text-slate-700 text-sm font-semibold mb-2">New 4-digit PIN</label>
                <input type="password" inputMode="numeric" maxLength={4} required value={newPin}
                  onChange={(e) => setNewPin(e.target.value)} placeholder="••••" className={`${inpCenter} text-2xl`} />
              </div>
              <div>
                <label className="block text-slate-700 text-sm font-semibold mb-2">Confirm PIN</label>
                <input type="password" inputMode="numeric" maxLength={4} required value={confirm}
                  onChange={(e) => setConfirm(e.target.value)} placeholder="••••" className={`${inpCenter} text-2xl`} />
              </div>
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Save new PIN <ArrowRight className="w-5 h-5" /></>}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link href="/auth/login" className="text-sm text-slate-500 hover:text-slate-700">← Back to login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
