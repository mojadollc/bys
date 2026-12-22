'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2, Save, AlertTriangle, Mail, Phone, ArrowRight,
  LogOut, Star, Shield, Edit3, ChevronRight, Bell, Settings,
  MapPin, Globe, Navigation,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name:      user?.name      ?? '',
    phone:     user?.phone     ?? '',
    avatarUrl: user?.avatarUrl ?? '',
  });
  const [loading,      setLoading]      = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [error,        setError]        = useState('');
  const [loggingOut,   setLoggingOut]   = useState(false);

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
      setEditing(false);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.replace('/');
  }

  const initials = user?.name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() ?? '?';

  return (
    <div className="space-y-4 max-w-xl pb-4">

      {/* ── Hero card ── */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-orange-400 p-6">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm border-2 border-white/30 flex items-center justify-center text-white font-black text-3xl flex-shrink-0 shadow-lg">
            {user?.avatarUrl
              ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover rounded-2xl" />
              : initials}
          </div>
          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-white font-black text-xl leading-tight truncate">{user?.name}</h1>
            <p className="text-white/70 text-sm truncate">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {user?.isEmailVerified
                ? <span className="flex items-center gap-1 text-xs bg-white/20 text-white px-2 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3" /> Verified</span>
                : <span className="flex items-center gap-1 text-xs bg-red-500/30 text-red-100 px-2 py-0.5 rounded-full"><AlertTriangle className="w-3 h-3" /> Unverified</span>}
              <span className="flex items-center gap-1 text-xs bg-white/20 text-white px-2 py-0.5 rounded-full">
                <Star className="w-3 h-3" /> {user?.rewardPoints ?? 0} pts
              </span>
            </div>
          </div>
          {/* Edit toggle */}
          <button
            onClick={() => setEditing((v) => !v)}
            className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Action required banner ── */}
      {isIncomplete && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <p className="text-amber-300 text-sm font-bold">Action required to buy tickets</p>
          </div>
          <div className="space-y-2">
            {needsEmailVerification && (
              <Link href="/auth/verify-email" className="flex items-center justify-between bg-[#1a1a1a] border border-amber-500/30 rounded-xl px-3 py-2.5 active:bg-white/5 transition-colors">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-red-400" />
                  <span className="text-white text-sm">Verify your email</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#888888]" />
              </Link>
            )}
            {needsPhone && (
              <Link href="/auth/verify-phone" className="flex items-center justify-between bg-[#1a1a1a] border border-amber-500/30 rounded-xl px-3 py-2.5 active:bg-white/5 transition-colors">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-red-400" />
                  <span className="text-white text-sm">Add phone number</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#888888]" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* ── Quick links ── */}
      {!editing && (
        <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl divide-y divide-[#2d2d2d]">
          {/* Admin Console — only for ADMIN / SUB_ADMIN */}
          {(user?.role === 'ADMIN' || user?.role === 'SUB_ADMIN') && (
            <Link href="/admin" className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                <Settings className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex-1">
                <span className="text-white text-sm font-medium">Admin Console</span>
                <p className="text-indigo-400 text-xs">
                  {user.role === 'ADMIN' ? 'Full admin access' : 'Sub-admin access'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#888888]" />
            </Link>
          )}
          <Link href="/dashboard/notifications" className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
              <Bell className="w-4 h-4 text-brand-500" />
            </div>
            <span className="flex-1 text-white text-sm font-medium">Notifications</span>
            <ChevronRight className="w-4 h-4 text-[#888888]" />
          </Link>
          <Link href="/dashboard/tickets" className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-purple-400" />
            </div>
            <span className="flex-1 text-white text-sm font-medium">My Tickets</span>
            <ChevronRight className="w-4 h-4 text-[#888888]" />
          </Link>
        </div>
      )}

      {/* ── Feedback ── */}
      {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
      {saved && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Profile updated!
        </div>
      )}

      {/* ── Edit form ── */}
      {editing && (
        <form onSubmit={handleSubmit} className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-5 space-y-4">
          <h2 className="text-white font-bold text-base">Edit Profile</h2>

          <div>
            <label className="block text-[#888888] text-sm mb-1.5">Full Name</label>
            <input type="text" required value={form.name} onChange={set('name')} className="input" />
          </div>

          <div>
            <label className="block text-[#888888] text-sm mb-1.5">Email Address</label>
            <div className="relative">
              <input type="email" value={user?.email ?? ''} disabled className="input opacity-50 cursor-not-allowed" />
              {user?.isEmailVerified && <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />}
            </div>
            {!user?.isEmailVerified && (
              <p className="text-amber-400 text-xs mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Not verified — <a href="/auth/verify-email" className="underline">verify now</a>
              </p>
            )}
          </div>

          <div>
            <label className="block text-[#888888] text-sm mb-1.5">
              Phone <span className="text-red-400 text-xs">* required for tickets</span>
            </label>
            {user?.phone ? (
              <div className="relative">
                <input type="tel" inputMode="numeric" maxLength={11} pattern="09[0-9]{9}" placeholder="09000000000" value={form.phone} onChange={set('phone')} className="input w-full" />
                <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
              </div>
            ) : (
              <a href="/auth/verify-phone" className="flex items-center gap-3 w-full rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3">
                <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span className="flex-1 text-amber-300 text-sm">Verify via OTP</span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
              </a>
            )}
          </div>

          <div>
            <label className="block text-[#888888] text-sm mb-1.5">Avatar URL <span className="text-[#555555]">(optional)</span></label>
            <input type="url" value={form.avatarUrl} onChange={set('avatarUrl')} placeholder="https://…" className="input" />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setEditing(false)} className="flex-1 py-3 rounded-xl border border-[#3d3d3d] text-[#888888] text-sm font-semibold hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <Button type="submit" loading={loading} className="flex-1">
              <Save className="w-4 h-4" /> Save
            </Button>
          </div>
        </form>
      )}

      {/* ── IP & Location card ── */}
      {!editing && (user?.lastIp || user?.lastCity) && (
        <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-brand-500" />
            <p className="text-white text-sm font-bold">IP &amp; Location</p>
          </div>
          <div className="space-y-2.5">
            {user.lastIp && (
              <div className="flex items-center justify-between">
                <span className="text-[#888888] text-xs flex items-center gap-1.5"><Globe className="w-3 h-3" /> IP Address</span>
                <span className="text-white text-xs font-mono bg-[#111] px-2 py-1 rounded-lg">{user.lastIp}</span>
              </div>
            )}
            {(user.lastCity || user.lastCountry) && (
              <div className="flex items-center justify-between">
                <span className="text-[#888888] text-xs flex items-center gap-1.5"><MapPin className="w-3 h-3" /> Location</span>
                <span className="text-white text-xs">{[user.lastCity, user.lastCountry].filter(Boolean).join(', ')}</span>
              </div>
            )}
            {user.lastLatitude != null && user.lastLongitude != null && (
              <div className="flex items-center justify-between">
                <span className="text-[#888888] text-xs flex items-center gap-1.5"><Navigation className="w-3 h-3" /> Coordinates</span>
                <a
                  href={`https://maps.google.com/?q=${user.lastLatitude},${user.lastLongitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-400 text-xs font-mono hover:underline"
                >
                  {user.lastLatitude.toFixed(4)}, {user.lastLongitude.toFixed(4)}
                </a>
              </div>
            )}
            {user.lastSeenAt && (
              <div className="flex items-center justify-between">
                <span className="text-[#888888] text-xs">Last seen</span>
                <span className="text-[#888888] text-xs">{new Date(user.lastSeenAt).toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Logout ── */}
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-red-500/30 bg-red-500/5 text-red-400 font-bold text-sm active:bg-red-500/10 transition-colors disabled:opacity-60"
      >
        <LogOut className="w-4 h-4" />
        {loggingOut ? 'Signing out…' : 'Sign Out'}
      </button>

    </div>
  );
}
