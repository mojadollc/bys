'use client';
import { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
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

      {/* Avatar preview */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-brand-gradient flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
          {user?.name?.charAt(0).toUpperCase() ?? '?'}
        </div>
        <div>
          <p className="text-white font-semibold">{user?.name}</p>
          <p className="text-dark-200 text-sm">{user?.email}</p>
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
          <input type="email" value={user?.email ?? ''} disabled className="input opacity-50 cursor-not-allowed" />
          <p className="text-dark-300 text-xs mt-1">Email cannot be changed. Contact support if needed.</p>
        </div>
        <div>
          <label className="block text-dark-100 text-sm mb-1.5">Phone Number <span className="text-dark-300">(optional)</span></label>
          <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 234 567 8900" className="input" />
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
