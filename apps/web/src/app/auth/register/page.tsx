'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, UserPlus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    referralCode: params.get('ref') ?? '',
  });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await register({ email: form.email, name: form.name, password: form.password, referralCode: form.referralCode || undefined });
      setSuccess(true);
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Account Created!</h2>
        <p className="text-dark-100 mb-2">Welcome to BYS. You've received 50 welcome points!</p>
        <p className="text-dark-300 text-sm">Redirecting to your dashboard…</p>
      </div>
    );
  }

  return (
    <div className="card p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
        <p className="text-dark-100 text-sm">Join 180,000+ members and start winning</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Full Name</label>
          <input type="text" required value={form.name} onChange={set('name')} placeholder="Your full name" className="input" />
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Email</label>
          <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" className="input" />
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Password</label>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'} required minLength={8}
              value={form.password} onChange={set('password')} placeholder="Min. 8 characters" className="input pr-10"
            />
            <button type="button" onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-300 hover:text-white">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Confirm Password</label>
          <input type="password" required value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password" className="input" />
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Referral Code <span className="text-dark-300">(optional)</span></label>
          <input type="text" value={form.referralCode} onChange={set('referralCode')} placeholder="Enter referral code" className="input" />
        </div>

        <Button type="submit" loading={loading} className="w-full py-3">
          Create Account <UserPlus className="w-4 h-4" />
        </Button>
      </form>

      <p className="mt-4 text-center text-dark-300 text-xs">
        By registering you agree to our{' '}
        <Link href="/terms" className="text-brand-400 hover:underline">Terms</Link> and{' '}
        <Link href="/privacy" className="text-brand-400 hover:underline">Privacy Policy</Link>.
      </p>
      <p className="mt-4 text-center text-dark-200 text-sm">
        Already have an account?{' '}
        <Link href="/auth/login" className="text-brand-400 hover:text-brand-300 font-medium">Sign in</Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
