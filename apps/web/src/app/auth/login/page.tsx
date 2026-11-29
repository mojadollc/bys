'use client';
import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

function LoginForm() {
  const { login, user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') ?? '/dashboard';

  const [form, setForm]     = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  // Redirect after login based on role
  useEffect(() => {
    if (user) router.push(user.role === 'ADMIN' ? '/admin' : from);
  }, [user, router, from]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Welcome back</h1>
        <p className="text-dark-100 text-sm">Sign in to your BYS account</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Email</label>
          <input
            type="email" required autoComplete="email"
            value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="you@example.com" className="input"
          />
        </div>

        <div>
          <div className="flex justify-between mb-1.5">
            <label className="text-dark-100 text-sm">Password</label>
            <Link href="/auth/forgot-password" className="text-brand-400 text-xs hover:text-brand-300">Forgot password?</Link>
          </div>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'} required autoComplete="current-password"
              value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="••••••••" className="input pr-10"
            />
            <button type="button" onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full py-3">
          Sign In <LogIn className="w-4 h-4" />
        </Button>
      </form>

      <p className="mt-6 text-center text-dark-200 text-sm">
        Don't have an account?{' '}
        <Link href="/auth/register" className="text-brand-400 hover:text-brand-300 font-medium">Create one</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
