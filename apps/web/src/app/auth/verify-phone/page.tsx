'use client';
import { useEffect, useRef, useState } from 'react';
import { Phone, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import type { ConfirmationResult, RecaptchaVerifier as RV } from 'firebase/auth';
import { authApi } from '@/lib/auth/api';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

type Step = 'input' | 'otp' | 'done' | 'error';

export default function VerifyPhonePage() {
  const { user, refreshUser }           = useAuth();
  const [step, setStep]                 = useState<Step>('input');
  const [phone, setPhone]               = useState(user?.phone ?? '');
  const [otp, setOtp]                   = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptchaRef                    = useRef<RV | null>(null);
  const containerRef                    = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => { recaptchaRef.current?.clear(); };
  }, []);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { RecaptchaVerifier, signInWithPhoneNumber } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');
      if (!auth) throw new Error('Firebase is not configured. Contact the administrator.');

      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, containerRef.current!, { size: 'invisible' });
      }
      const result = await signInWithPhoneNumber(auth, phone.trim(), recaptchaRef.current);
      setConfirmation(result);
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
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
      await authApi.verifyFirebasePhone(idToken, phone.trim());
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
    recaptchaRef.current?.clear();
    recaptchaRef.current = null;
  }

  return (
    <div className="card p-8 max-w-md mx-auto">
      {/* invisible recaptcha container */}
      <div ref={containerRef} />

      {step === 'input' && (
        <form onSubmit={handleSendOtp} className="space-y-5 text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <Phone className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">Verify Phone Number</h2>
          <p className="text-dark-100 text-sm">Enter your mobile number. We'll send a one-time code via SMS.</p>
          <div className="text-left">
            <label className="block text-dark-100 text-sm mb-1.5">Phone Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+63 9XX XXX XXXX"
              className="input w-full"
            />
            <p className="text-dark-400 text-xs mt-1">Include country code, e.g. +63 for Philippines</p>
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

      {step === 'error' && (
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-white">Verification Failed</h2>
          <p className="text-red-400 text-sm">{error}</p>
          <button onClick={resetToInput} className="btn-secondary">Try Again</button>
        </div>
      )}
    </div>
  );
}
