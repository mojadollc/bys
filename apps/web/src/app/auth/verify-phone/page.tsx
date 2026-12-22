'use client';
import { useEffect, useRef, useState } from 'react';
import { Phone, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import type { ConfirmationResult, RecaptchaVerifier as RV } from 'firebase/auth';
import { authApi } from '@/lib/auth/api';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

type Step = 'input' | 'otp' | 'done';

const COUNTRIES = [
  { code: 'PH', label: '🇵🇭 +63', prefix: '+63', placeholder: '09000000000' },
  { code: 'CA', label: '🇨🇦 +1',  prefix: '+1',  placeholder: '(XXX) XXX-XXXX' },
] as const;

/** Normalise local formats to E.164 */
function toE164(raw: string, prefix: string): string {
  const digits = raw.replace(/\D/g, '');
  if (prefix === '+63') {
    // 09XXXXXXXXX → +639XXXXXXXXX
    if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
    if (digits.startsWith('63')) return `+${digits}`;
    return `+63${digits}`;
  }
  // Canada: strip leading 1 if present
  if (digits.startsWith('1') && digits.length === 11) return `+${digits}`;
  return `+1${digits}`;
}

const RECAPTCHA_ID = 'bys-recaptcha-container';

export default function VerifyPhonePage() {
  const { user, refreshUser }           = useAuth();
  const [step, setStep]                 = useState<Step>('input');
  const [country, setCountry]           = useState<typeof COUNTRIES[number]>(COUNTRIES[0]!);
  const [phone, setPhone]               = useState('');
  const [otp, setOtp]                   = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptchaRef                    = useRef<RV | null>(null);

  // Pre-fill from user profile, stripping country prefix back to local
  useEffect(() => {
    if (user?.phone) setPhone(user.phone);
  }, [user?.phone]);

  function clearRecaptcha() {
    try { recaptchaRef.current?.clear(); } catch { /* ignore */ }
    recaptchaRef.current = null;
    // Remove and re-add the container div so Firebase can re-render into it
    const old = document.getElementById(RECAPTCHA_ID);
    if (old) {
      const fresh = document.createElement('div');
      fresh.id = RECAPTCHA_ID;
      old.replaceWith(fresh);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setError('');
    clearRecaptcha();
    try {
      const { RecaptchaVerifier, signInWithPhoneNumber } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');
      if (!auth) throw new Error('Firebase is not configured. Contact the administrator.');

      const e164 = toE164(phone.trim(), country.prefix);

      recaptchaRef.current = new RecaptchaVerifier(auth, RECAPTCHA_ID, { size: 'invisible' });
      await recaptchaRef.current.render();

      const result = await signInWithPhoneNumber(auth, e164, recaptchaRef.current);
      setConfirmation(result);
      setPhone(e164); // store normalised for display
      setStep('otp');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const code = (err as any)?.code ?? '';
      setError(`${msg}${code ? ` (${code})` : ''}`);
      clearRecaptcha();
    } finally { setLoading(false); }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmation || !otp.trim()) return;
    setLoading(true);
    setError('');
    try {
      const result  = await confirmation.confirm(otp.trim());
      const idToken = await result.user.getIdToken();
      await authApi.verifyFirebasePhone(idToken, phone);
      await refreshUser();
      setStep('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally { setLoading(false); }
  }

  function resetToInput() {
    setStep('input');
    setOtp('');
    setError('');
    clearRecaptcha();
  }

  return (
    <div className="card p-8 max-w-md mx-auto">
      {/* reCAPTCHA mounts here — must have a stable id */}
      <div id={RECAPTCHA_ID} />

      {step === 'input' && (
        <form onSubmit={handleSendOtp} className="space-y-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <Phone className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">Verify Phone Number</h2>
          <p className="text-dark-100 text-sm">Enter your mobile number. We'll send a one-time code via SMS.</p>

          <div className="text-left">
            <label className="block text-dark-100 text-sm mb-1.5">Phone Number</label>
            <div className="flex gap-2">
              <select
                value={country.code}
                onChange={(e) => {
                  setCountry(COUNTRIES.find((c) => c.code === e.target.value) ?? COUNTRIES[0]!);
                  setPhone('');
                }}
                className="input w-36 flex-shrink-0"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={country.code === 'PH' ? 11 : 14}
                pattern={country.code === 'PH' ? '09[0-9]{9}' : undefined}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={country.placeholder}
                className="input flex-1"
              />
            </div>
            <p className="text-dark-400 text-xs mt-1">
              {country.code === 'PH'
                ? 'Enter as 09000000000'
                : 'Enter as (XXX) XXX-XXXX or +1XXXXXXXXXX'}
            </p>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
            Send OTP
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <Phone className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">Enter OTP</h2>
          <p className="text-dark-100 text-sm">
            A 6-digit code was sent to <span className="text-white font-semibold">{phone}</span>
          </p>
          <div className="text-left">
            <label className="block text-dark-100 text-sm mb-1.5">One-Time Code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="input w-full text-center text-2xl tracking-[0.5em] font-mono"
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Verify Code
          </button>
          <button type="button" onClick={resetToInput} className="text-dark-300 text-xs hover:text-white transition-colors">
            ← Change number
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="text-center space-y-4">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
          <h2 className="text-2xl font-bold text-white">Phone Verified!</h2>
          <p className="text-dark-100 text-sm">{phone} has been verified successfully.</p>
          <Link href="/dashboard/profile" className="btn-primary inline-block">Back to Profile</Link>
        </div>
      )}
    </div>
  );
}
