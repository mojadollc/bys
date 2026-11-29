'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2 } from 'lucide-react';
import { authApi } from '@/lib/auth/api';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Check your email</h2>
        <p className="text-dark-100 mb-6">If an account exists for <strong className="text-white">{email}</strong>, we've sent a password reset link.</p>
        <Link href="/auth/login" className="btn-secondary">Back to Login</Link>
      </div>
    );
  }

  return (
    <div className="card p-8">
      <div className="mb-8">
        <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4">
          <Mail className="w-6 h-6 text-brand-500" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-1">Forgot your password?</h1>
        <p className="text-dark-100 text-sm">Enter your email and we'll send you a reset link.</p>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Email Address</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input" />
        </div>
        <Button type="submit" loading={loading} className="w-full py-3">Send Reset Link</Button>
      </form>

      <p className="mt-6 text-center text-dark-200 text-sm">
        <Link href="/auth/login" className="text-brand-400 hover:text-brand-300">← Back to login</Link>
      </p>
    </div>
  );
}
