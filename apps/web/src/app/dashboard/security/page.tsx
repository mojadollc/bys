'use client';
import { useState } from 'react';
import { Eye, EyeOff, Shield, CheckCircle2, Lock, Smartphone } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { Button } from '@/components/ui/Button';

export default function SecurityPage() {
  const { user, refreshUser, logout } = useAuth();

  const [pwForm, setPwForm]         = useState({ current: '', next: '', confirm: '' });
  const [showPw, setShowPw]         = useState(false);
  const [pwLoading, setPwLoading]   = useState(false);
  const [pwError, setPwError]       = useState('');
  const [pwSaved, setPwSaved]       = useState(false);
  const [tfaLoading, setTfaLoading] = useState(false);

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    if (pwForm.next !== pwForm.confirm) { setPwError('Passwords do not match'); return; }
    setPwLoading(true);
    try {
      await authApi.changePassword(pwForm.current, pwForm.next);
      setPwSaved(true);
      setPwForm({ current: '', next: '', confirm: '' });
      setTimeout(() => { setPwSaved(false); logout(); }, 2000);
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setPwLoading(false);
    }
  }

  async function toggleTwoFactor() {
    setTfaLoading(true);
    try {
      await authApi.updateSecurity({ isTwoFactorEnabled: !user?.isTwoFactorEnabled });
      await refreshUser();
    } catch {}
    finally { setTfaLoading(false); }
  }

  return (
    <div className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-white mb-1">Security Settings</h1>
        <p className="text-[#888888] text-sm">Manage your password and account security.</p>
      </div>

      {/* Change password */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
            <Lock className="w-5 h-5 text-brand-500" />
          </div>
          <div>
            <h2 className="text-white font-bold">Change Password</h2>
            <p className="text-[#888888] text-xs">You&apos;ll be signed out after changing your password.</p>
          </div>
        </div>

        {pwError && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{pwError}</div>}
        {pwSaved && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Password changed. Signing you out…
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-[#888888] text-sm font-medium mb-1.5">Current Password</label>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} required value={pwForm.current}
                onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))}
                placeholder="••••••••" className="input pr-10" />
              <button type="button" onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-white">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[#888888] text-sm font-medium mb-1.5">New Password</label>
            <input type="password" required minLength={8} value={pwForm.next}
              onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))}
              placeholder="Min. 8 characters" className="input" />
          </div>
          <div>
            <label className="block text-[#888888] text-sm font-medium mb-1.5">Confirm New Password</label>
            <input type="password" required value={pwForm.confirm}
              onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))}
              placeholder="Repeat new password" className="input" />
          </div>
          <Button type="submit" loading={pwLoading} className="w-full">Update Password</Button>
        </form>
      </div>

      {/* 2FA */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-brand-500" />
            </div>
            <div>
              <h2 className="text-white font-bold">Two-Factor Authentication</h2>
              <p className="text-[#888888] text-xs">Add an extra layer of security to your account.</p>
            </div>
          </div>
          <button
            onClick={toggleTwoFactor}
            disabled={tfaLoading}
            className={`relative w-12 h-6 rounded-full transition-colors ${user?.isTwoFactorEnabled ? 'bg-brand-500' : 'bg-[#3d3d3d]'}`}
          >
            <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${user?.isTwoFactorEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
        {user?.isTwoFactorEnabled && (
          <p className="mt-3 text-emerald-400 text-xs flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Two-factor authentication is enabled
          </p>
        )}
        <p className="mt-3 text-[#555555] text-xs">Full TOTP setup coming in a future update.</p>
      </div>

      {/* Account status */}
      <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-brand-500" />
          </div>
          <h2 className="text-white font-bold">Account Status</h2>
        </div>
        <div className="space-y-0 divide-y divide-[#2d2d2d] text-sm">
          {[
            ['Email Verified',  user?.isEmailVerified ? '✅ Verified' : '⚠️ Not verified'],
            ['Two-Factor Auth', user?.isTwoFactorEnabled ? '✅ Enabled' : '❌ Disabled'],
            ['Account Role',    user?.role ?? '—'],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-3">
              <span className="text-[#888888]">{label}</span>
              <span className="text-white font-medium">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
