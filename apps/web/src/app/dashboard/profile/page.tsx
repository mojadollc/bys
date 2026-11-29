'use client';
import { useState } from 'react';
import { CheckCircle2, Save, AlertTriangle, Mail, Phone, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { Button } from '@/components/ui/Button';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name:      user?.name      ?? '',
    phone:     user?.phone     ?? '',
    avatarUrl: user?.avatarUrl ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState('');

  const needsEmailVerification = !user?.isEmailVerified;
  const needsPhone             = !user?.phone?.trim();
  const isIncomplete           = needsEmailVerification || needsPhone;

  function set(key: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.updateProfile({ name: form.name, phone: form.phone || undefined, avatarUrl: form.avatarUrl || undefined });
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-3xl font-black text-white mb-1">Profile Settings</h1>
        <p className="text-dark-100">Update your personal information.</p>
      </div>

      {/* Verification status banner */}
      {isIncomplete && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-300 text-sm font-semibold">Action required to purchase tickets</p>
              <p className="text-amber-400/80 text-xs mt-0.5">Complete the items below before you can buy raffle slots.</p>
            </div>
          </div>
          <div className="space-y-2">
            {needsEmailVerification && (
              <div className="flex items-center justify-between bg-dark-800 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-red-400" />
                  <span className="text-white text-xs">Email not verified</span>
                </div>
                <a href="/auth/verify-email" className="text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors">
                  Verify →
                </a>
              </div>
            )}
            {needsPhone && (
              <div className="flex items-center gap-2 bg-dark-800 rounded-lg px-3 py-2">
                <Phone className="w-4 h-4 text-red-400" />
                <span className="text-white text-xs">Phone number missing — add it below</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Avatar preview */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-brand-gradient flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
          {user?.name?.charAt(0).toUpperCase() ?? '?'}
        </div>
        <div>
          <p className="text-white font-semibold">{user?.name}</p>
          <p className="text-dark-200 text-sm">{user?.email}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            {user?.isEmailVerified
              ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              : <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
            <span className={`text-xs ${user?.isEmailVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
              {user?.isEmailVerified ? 'Email verified' : 'Email not verified'}
            </span>
          </div>
          <p className="text-brand-400 text-xs mt-0.5">{user?.rewardPoints} reward points</p>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
      {saved && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Profile updated successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Full Name</label>
          <input type="text" required value={form.name} onChange={set('name')} className="input" />
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Email Address</label>
          <div className="relative">
            <input type="email" value={user?.email ?? ''} disabled className="input opacity-50 cursor-not-allowed" />
            {user?.isEmailVerified && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
            )}
          </div>
          {!user?.isEmailVerified && (
            <p className="text-amber-400 text-xs mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Not verified —{' '}
              <a href="/auth/verify-email" className="underline hover:text-amber-300">verify your email</a>
            </p>
          )}
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">
            Phone Number <span className="text-red-400 text-xs font-semibold">* required to purchase tickets</span>
          </label>
          {user?.phone ? (
            <div className="relative">
              <input type="tel" value={form.phone} onChange={set('phone')} className="input w-full" />
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
            </div>
          ) : (
            <a
              href="/auth/verify-phone"
              className="flex items-center gap-3 w-full rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 hover:border-amber-500/70 transition-colors"
            >
              <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span className="flex-1 text-amber-300 text-sm">Verify phone number via OTP</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </a>
          )}
          {needsPhone && (
            <p className="text-amber-400 text-xs mt-1">Add your phone number to unlock ticket purchases.</p>
          )}
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Avatar URL <span className="text-dark-300">(optional)</span></label>
          <input type="url" value={form.avatarUrl} onChange={set('avatarUrl')} placeholder="https://example.com/avatar.jpg" className="input" />
        </div>
        <Button type="submit" loading={loading} className="w-full">
          <Save className="w-4 h-4" /> Save Changes
        </Button>
      </form>
    </div>
  );
}
