'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { authApi } from '@/lib/auth/api';
import { Button } from '@/components/ui/Button';

function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token  = params.get('token') ?? '';

  const [form, setForm]       = useState({ password: '', confirm: '' });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword(token, form.password);
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Password Reset!</h2>
        <p className="text-dark-100">Redirecting to login…</p>
      </div>
    );
  }

  return (
    <div className="card p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Set new password</h1>
        <p className="text-dark-100 text-sm">Choose a strong password for your account.</p>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
      {!token && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">Invalid reset link.</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">New Password</label>
          <div className="relative">
            <input type={showPw ? 'text' : 'password'} required minLength={8}
              value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Min. 8 characters" className="input pr-10" />
            <button type="button" onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Confirm Password</label>
          <input type="password" required value={form.confirm}
            onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
            placeholder="Repeat password" className="input" />
        </div>
        <Button type="submit" loading={loading} disabled={!token} className="w-full py-3">Reset Password</Button>
      </form>

      <p className="mt-6 text-center text-dark-200 text-sm">
        <Link href="/auth/login" className="text-brand-400 hover:text-brand-300">← Back to login</Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
