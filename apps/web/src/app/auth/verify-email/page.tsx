'use client';
import { useState, useEffect } from 'react';
import { Mail, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { authApi } from '@/lib/auth/api';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

type Step = 'send' | 'sent' | 'verifying' | 'done' | 'error';

export default function VerifyEmailPage() {
  const { user, refreshUser } = useAuth();
  const [step, setStep]   = useState<Step>('send');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Check on mount if this is a Firebase email-link callback
  useEffect(() => {
    async function tryComplete() {
      // Dynamically import so the page doesn't crash if Firebase isn't configured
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
    <div className="card p-8 text-center max-w-md mx-auto">
      {(step === 'send' || step === 'sent') && step === 'send' && (
        <>
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-5">
            <Mail className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Verify Your Email</h2>
          <p className="text-dark-100 text-sm mb-1">We'll send a sign-in link to:</p>
          <p className="text-white font-semibold mb-6">{user?.email}</p>
          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
          <button
            onClick={handleSendLink}
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
            Send Verification Link
          </button>
        </>
      )}

      {step === 'sent' && (
        <>
          <Mail className="w-16 h-16 text-brand-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Check Your Email</h2>
          <p className="text-dark-100 text-sm mb-6">
            A verification link has been sent to <span className="text-white font-semibold">{user?.email}</span>.
            Click the link in the email to verify your account.
          </p>
          <p className="text-dark-300 text-xs">Didn't receive it?{' '}
            <button onClick={handleSendLink} disabled={loading} className="text-brand-400 hover:text-brand-300 underline">
              {loading ? 'Sending…' : 'Resend'}
            </button>
          </p>
        </>
      )}

      {(step === 'verifying' || (step === 'send' && loading)) && (
        <>
          <Loader2 className="w-12 h-12 text-brand-500 mx-auto mb-4 animate-spin" />
          <h2 className="text-xl font-bold text-white">Verifying your email…</h2>
        </>
      )}

      {step === 'done' && (
        <>
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Email Verified!</h2>
          <p className="text-dark-100 mb-6">Your email has been verified successfully.</p>
          <Link href="/dashboard/profile" className="btn-primary">Back to Profile</Link>
        </>
      )}

      {step === 'error' && (
        <>
          <h2 className="text-2xl font-bold text-white mb-2">Verification Failed</h2>
          <p className="text-red-400 text-sm mb-6">{error}</p>
          <button onClick={() => { setStep('send'); setError(''); }} className="btn-secondary">Try Again</button>
        </>
      )}
    </div>
  );
}
