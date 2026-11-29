'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { authApi } from '@/lib/auth/api';

function VerifyEmailContent() {
  const params = useSearchParams();
  const token  = params.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('No verification token provided.'); return; }
    authApi.verifyEmail(token)
      .then(() => setStatus('success'))
      .catch((err: Error) => { setStatus('error'); setMessage(err.message); });
  }, [token]);

  return (
    <div className="card p-8 text-center">
      {status === 'loading' && (
        <>
          <Loader2 className="w-12 h-12 text-brand-500 mx-auto mb-4 animate-spin" />
          <h2 className="text-xl font-bold text-white">Verifying your email…</h2>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Email Verified!</h2>
          <p className="text-dark-100 mb-6">Your email has been verified successfully.</p>
          <Link href="/dashboard" className="btn-primary">Go to Dashboard</Link>
        </>
      )}
      {status === 'error' && (
        <>
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Verification Failed</h2>
          <p className="text-dark-100 mb-6">{message || 'Invalid or expired verification link.'}</p>
          <Link href="/dashboard" className="btn-secondary">Back to Dashboard</Link>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
