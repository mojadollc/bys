'use client';
import { useState, useEffect } from 'react';
import { Mail, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { authApi } from '@/lib/auth/api';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import Image from 'next/image';

type Step = 'send' | 'sent' | 'verifying' | 'done' | 'error';

export default function VerifyEmailPage() {
  const { user, refreshUser } = useAuth();
  const [step, setStep]       = useState<Step>('send');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function tryComplete() {
      let isLink = false;
      try {
        const { isSignInWithEmailLink } = await import('firebase/auth');
        const { auth } = await import('@/lib/firebase');
        if (!auth) return;
        isLink = isSignInWithEmailLink(auth, window.location.href);
      } catch { return; }

      if (!isLink) return;

      setStep('verifying');
      setLoading(true);
      try {
        const { signInWithEmailLink } = await import('firebase/auth');
        const { auth } = await import('@/lib/firebase');
        const email = user?.email ?? window.localStorage.getItem('bys_verify_email') ?? '';
        if (!email) { setError('Could not determine email address. Please try again.'); setStep('error'); return; }
        const result = await signInWithEmailLink(auth, email, window.location.href);
        const idToken = await result.user.getIdToken();
        await authApi.verifyFirebaseEmail(idToken);
        await refreshUser();
        window.localStorage.removeItem('bys_verify_email');
        setStep('done');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Verification failed');
        setStep('error');
      } finally { setLoading(false); }
    }
    tryComplete();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSendLink() {
    if (!user?.email) return;
    setLoading(true);
    setError('');
    try {
      const { sendSignInLinkToEmail } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');
      if (!auth) throw new Error('Firebase is not configured. Contact the administrator.');
      await sendSignInLinkToEmail(auth, user.email, {
        url: `${window.location.origin}/auth/verify-email`,
        handleCodeInApp: true,
      });
      window.localStorage.setItem('bys_verify_email', user.email);
      setStep('sent');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send link');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center pt-20 md:pt-0">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">

        {/* Header */}
        <div className="flex items-center px-5 pt-8 pb-6 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="MyLuckyWheels" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col items-center px-5 pb-10 pt-8 text-center">

          {/* Send step */}
          {step === 'send' && (
            <>
              <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-5">
                <Mail className="w-8 h-8 text-brand-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">Verify Your Email</h2>
              <p className="text-slate-500 text-sm mb-1">We'll send a sign-in link to:</p>
              <p className="text-slate-900 font-semibold mb-6">{user?.email}</p>
              {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
              <button
                onClick={handleSendLink}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]"
              >
                {loading
                  ? <Loader2 className="w-5 h-5 animate-spin" />
                  : <><ArrowRight className="w-4 h-4" /> Send Verification Link</>}
              </button>
            </>
          )}

          {/* Sent step */}
          {step === 'sent' && (
            <>
              <Mail className="w-16 h-16 text-brand-500 mb-4" />
              <h2 className="text-2xl font-black text-slate-900 mb-2">Check Your Email</h2>
              <p className="text-slate-500 text-sm mb-6">
                A verification link has been sent to{' '}
                <span className="text-slate-900 font-semibold">{user?.email}</span>.
                Click the link in the email to verify your account.
              </p>
              <p className="text-slate-400 text-xs">
                Didn&apos;t receive it?{' '}
                <button onClick={handleSendLink} disabled={loading} className="text-brand-600 hover:text-brand-700 font-semibold underline">
                  {loading ? 'Sending…' : 'Resend'}
                </button>
              </p>
            </>
          )}

          {/* Verifying step */}
          {(step === 'verifying' || (step === 'send' && loading)) && (
            <>
              <Loader2 className="w-12 h-12 text-brand-500 mb-4 animate-spin" />
              <h2 className="text-xl font-black text-slate-900">Verifying your email…</h2>
            </>
          )}

          {/* Done step */}
          {step === 'done' && (
            <>
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4" />
              <h2 className="text-2xl font-black text-slate-900 mb-2">Email Verified!</h2>
              <p className="text-slate-500 mb-6">Your email has been verified successfully.</p>
              <Link
                href="/dashboard/profile"
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all min-h-[56px]"
              >
                Back to Profile
              </Link>
            </>
          )}

          {/* Error step */}
          {step === 'error' && (
            <>
              <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mb-5">
                <Mail className="w-8 h-8 text-red-400" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">Verification Failed</h2>
              <p className="text-red-500 text-sm mb-6">{error}</p>
              <button
                onClick={() => { setStep('send'); setError(''); }}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-slate-200 text-slate-700 font-black text-base active:scale-[0.98] transition-all min-h-[56px] hover:border-brand-300 hover:text-brand-600"
              >
                Try Again
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
