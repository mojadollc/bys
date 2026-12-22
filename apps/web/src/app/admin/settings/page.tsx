'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { adminApi } from '@/lib/auth/admin-api';
import {
  Eye, EyeOff, Save, Lock, User, CheckCircle2, Mail,
  Settings, CreditCard, Copy, ExternalLink, Cloud, Loader2, Check, RefreshCw, Flame, Timer,
  Bell, ShieldCheck, Globe, RotateCcw, KeyRound,
} from 'lucide-react';
import { tokenStore, decodeJwt } from '@/lib/auth/tokens';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'https://bys.beegoo.app/api';

const inputCls = 'w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition font-mono';
const labelCls = 'block text-xs font-medium text-gray-400 mb-1';

function Card({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-800">
        <div className="w-8 h-8 rounded-lg bg-indigo-600/20 flex items-center justify-center">
          <Icon className="w-4 h-4 text-indigo-400" />
        </div>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
      </div>
      <div className="px-5 py-5">{children}</div>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <button type="button" onClick={copy} className="flex-shrink-0 p-2 rounded-lg border border-gray-700 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors" title="Copy">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function EnvField({ label, envKey, value, onChange, secret }: {
  label: string; envKey: string; value: string;
  onChange: (v: string) => void; secret?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className={labelCls}>{label}</label>
        <code className="text-xs text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded">{envKey}</code>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={secret && !show ? 'password' : 'text'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${envKey}`}
            className={inputCls}
          />
          {secret && (
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
        </div>
        <CopyButton value={value} />
      </div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const isFullAdmin = user?.role === 'ADMIN';

  // Profile
  const [profile, setProfile] = useState({ name: user?.name ?? '', phone: user?.phone ?? '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Password
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  // Email verify
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');

  // R2 env vars
  const [r2, setR2] = useState({ R2_ACCOUNT_ID: '', R2_BUCKET: '', R2_ACCESS_KEY_ID: '', R2_SECRET_ACCESS_KEY: '', R2_PUBLIC_URL: '' });
  const [r2Saving, setR2Saving] = useState(false);
  const [r2Msg, setR2Msg] = useState('');
  const [r2Err, setR2Err] = useState('');

  // Email / SMTP
  const [smtp, setSmtp] = useState({ SMTP_HOST: '', SMTP_PORT: '', SMTP_USER: '', SMTP_PASS: '', SMTP_FROM: '' });
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpMsg, setSmtpMsg] = useState('');
  const [smtpErr, setSmtpErr] = useState('');

  // Security
  const [sec, setSec] = useState({ JWT_SECRET: '' });
  const [secSaving, setSecSaving] = useState(false);
  const [secMsg, setSecMsg] = useState('');
  const [secErr, setSecErr] = useState('');

  // Push / VAPID
  const [vapid, setVapid] = useState({ VAPID_SUBJECT: '', VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '' });
  const [vapidSaving, setVapidSaving] = useState(false);
  const [vapidMsg, setVapidMsg] = useState('');
  const [vapidErr, setVapidErr] = useState('');

  // Runtime flags
  const [flags, setFlags] = useState({ NODE_ENV: '', ARENA_SANDBOX_SEED_ENABLED: 'false', NEXT_PUBLIC_API_URL: '' });
  const [flagsSaving, setFlagsSaving] = useState(false);
  const [flagsMsg, setFlagsMsg] = useState('');
  const [flagsErr, setFlagsErr] = useState('');

  useEffect(() => {
    if (!isFullAdmin) return; // env vars are ADMIN-only
    adminApi.getEnvVars().then((env) => {
      setR2((f) => ({
        R2_ACCOUNT_ID:      env.R2_ACCOUNT_ID      || f.R2_ACCOUNT_ID,
        R2_BUCKET:          env.R2_BUCKET          || f.R2_BUCKET,
        R2_ACCESS_KEY_ID:   env.R2_ACCESS_KEY_ID   || f.R2_ACCESS_KEY_ID,
        R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY || f.R2_SECRET_ACCESS_KEY,
        R2_PUBLIC_URL:      env.R2_PUBLIC_URL      || f.R2_PUBLIC_URL,
      }));
      setSmtp((f) => ({
        SMTP_HOST: env.SMTP_HOST || f.SMTP_HOST,
        SMTP_PORT: env.SMTP_PORT || f.SMTP_PORT,
        SMTP_USER: env.SMTP_USER || f.SMTP_USER,
        SMTP_PASS: env.SMTP_PASS || f.SMTP_PASS,
        SMTP_FROM: env.SMTP_FROM || f.SMTP_FROM,
      }));
      setSec((f) => ({ JWT_SECRET: env.JWT_SECRET || f.JWT_SECRET }));
      setVapid((f) => ({
        VAPID_SUBJECT:     env.VAPID_SUBJECT     || f.VAPID_SUBJECT,
        VAPID_PUBLIC_KEY:  env.VAPID_PUBLIC_KEY  || f.VAPID_PUBLIC_KEY,
        VAPID_PRIVATE_KEY: env.VAPID_PRIVATE_KEY || f.VAPID_PRIVATE_KEY,
      }));
      setFlags((f) => ({
        NODE_ENV:                   env.NODE_ENV                   || f.NODE_ENV,
        ARENA_SANDBOX_SEED_ENABLED: env.ARENA_SANDBOX_SEED_ENABLED || f.ARENA_SANDBOX_SEED_ENABLED,
        NEXT_PUBLIC_API_URL:        env.NEXT_PUBLIC_API_URL        || f.NEXT_PUBLIC_API_URL,
      }));
      if (env.SLOT_TTL_SECONDS) setSlotTtlMinutes(String(Math.round(+env.SLOT_TTL_SECONDS / 60)));
      setPay((f) => ({
        PAYMENT_PROVIDER:    env.PAYMENT_PROVIDER    || f.PAYMENT_PROVIDER,
        MOCK_WEBHOOK_SECRET: env.MOCK_WEBHOOK_SECRET || f.MOCK_WEBHOOK_SECRET,
        HITPAY_API_KEY:      env.HITPAY_API_KEY      || f.HITPAY_API_KEY,
        HITPAY_WEBHOOK_SALT: env.HITPAY_WEBHOOK_SALT || f.HITPAY_WEBHOOK_SALT,
        STRIPE_SECRET_KEY:   env.STRIPE_SECRET_KEY   || f.STRIPE_SECRET_KEY,
        STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET || f.STRIPE_WEBHOOK_SECRET,
        HITPAY_FEE_PERCENT:    env.HITPAY_FEE_PERCENT    || f.HITPAY_FEE_PERCENT,
        HITPAY_FEE_FIXED_CENTS: env.HITPAY_FEE_FIXED_CENTS || f.HITPAY_FEE_FIXED_CENTS,
        STRIPE_FEE_PERCENT:    env.STRIPE_FEE_PERCENT    || f.STRIPE_FEE_PERCENT,
        STRIPE_FEE_FIXED_CENTS: env.STRIPE_FEE_FIXED_CENTS || f.STRIPE_FEE_FIXED_CENTS,
        XENDIT_SECRET_KEY:    env.XENDIT_SECRET_KEY    || f.XENDIT_SECRET_KEY,
        XENDIT_WEBHOOK_TOKEN: env.XENDIT_WEBHOOK_TOKEN || f.XENDIT_WEBHOOK_TOKEN,
        XENDIT_REDIRECT_URL:  env.XENDIT_REDIRECT_URL  || f.XENDIT_REDIRECT_URL,
      }));
    }).catch((err: unknown) => {
      setEnvLoadErr(err instanceof Error ? err.message : 'Failed to load env vars from API');
    });
    authApi.getFirebaseStatus().then(setFbStatus).catch(() => {});
  }, [isFullAdmin]);

  // Payment env vars
  const [pay, setPay] = useState({
    MOCK_WEBHOOK_SECRET: '', PAYMENT_PROVIDER: 'mock',
    HITPAY_API_KEY: '', HITPAY_WEBHOOK_SALT: '',
    STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
    HITPAY_FEE_PERCENT: '3.4', HITPAY_FEE_FIXED_CENTS: '1500',
    STRIPE_FEE_PERCENT: '3.4', STRIPE_FEE_FIXED_CENTS: '1500',
    XENDIT_SECRET_KEY: '', XENDIT_WEBHOOK_TOKEN: '', XENDIT_REDIRECT_URL: '',
  });
  const [paySaving, setPaySaving] = useState(false);
  const [payMsg, setPayMsg] = useState('');
  const [payErr, setPayErr] = useState('');

  const [fbStatus, setFbStatus] = useState<{ configured: boolean; projectId: string | null } | null>(null);

  // Slot hold duration
  const [slotTtlMinutes, setSlotTtlMinutes] = useState('3');
  const [slotTtlSaving, setSlotTtlSaving] = useState(false);
  const [slotTtlMsg, setSlotTtlMsg] = useState('');
  const [slotTtlErr, setSlotTtlErr] = useState('');

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault(); setProfileErr(''); setProfileMsg(''); setProfileSaving(true);
    try {
      await authApi.updateProfile({ name: profile.name, phone: profile.phone || undefined });
      await refreshUser();
      setProfileMsg('Profile updated.');
    } catch (err: unknown) { setProfileErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setProfileSaving(false); }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault(); setPwErr(''); setPwMsg('');
    if (pw.next !== pw.confirm) { setPwErr('Passwords do not match'); return; }
    if (pw.next.length < 8) { setPwErr('Minimum 8 characters'); return; }
    setPwSaving(true);
    try {
      await authApi.changePassword(pw.current, pw.next);
      setPwMsg('Password changed. Signing out…');
      setPw({ current: '', next: '', confirm: '' });
      setTimeout(() => logout(), 2500);
    } catch (err: unknown) { setPwErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setPwSaving(false); }
  }

  async function handleResendVerification() {
    setVerifyLoading(true); setVerifyMsg('');
    try { await authApi.forgotPassword(user?.email ?? ''); setVerifyMsg('Verification email sent.'); }
    catch { setVerifyMsg('Failed to send. Try again.'); }
    finally { setVerifyLoading(false); }
  }

  // Env load error
  const [envLoadErr, setEnvLoadErr] = useState('');

  // Restart state
  const [restarting, setRestarting] = useState(false);
  const [restartMsg, setRestartMsg] = useState('');

  const pollUntilOnline = useCallback(async () => {
    setRestarting(true);
    setRestartMsg('Restarting API…');
    // Wait a moment for the process to exit
    await new Promise((r) => setTimeout(r, 2000));
    // Poll health endpoint until it responds
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`${BASE}/health`);
        if (res.ok) {
          setRestartMsg('API is back online ✅');
          setRestarting(false);
          return;
        }
      } catch { /* still down */ }
      await new Promise((r) => setTimeout(r, 1500));
    }
    setRestartMsg('Restart timed out — check the server.');
    setRestarting(false);
  }, []);

  async function saveAndRestart(vars: Record<string, string>, onSuccess: () => void) {
    await adminApi.saveEnvVars(vars);
    onSuccess();
    try { await adminApi.restartApi(); } catch { /* process exits, request may fail */ }
    await pollUntilOnline();
  }

  async function handleR2Save(e: React.FormEvent) {
    e.preventDefault(); setR2Err(''); setR2Msg(''); setR2Saving(true);
    try {
      await saveAndRestart(r2, () => setR2Msg('Saved — restarting API…'));
    } catch (err: unknown) { setR2Err(err instanceof Error ? err.message : 'Failed'); }
    finally { setR2Saving(false); }
  }

  async function handleSmtpSave(e: React.FormEvent) {
    e.preventDefault(); setSmtpErr(''); setSmtpMsg(''); setSmtpSaving(true);
    try {
      await saveAndRestart(smtp, () => setSmtpMsg('Saved — restarting API…'));
    } catch (err: unknown) { setSmtpErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setSmtpSaving(false); }
  }

  async function handleSecSave(e: React.FormEvent) {
    e.preventDefault(); setSecErr(''); setSecMsg(''); setSecSaving(true);
    try {
      await saveAndRestart(sec, () => setSecMsg('Saved — restarting API… (all sessions invalidated)'));
    } catch (err: unknown) { setSecErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setSecSaving(false); }
  }

  async function handleVapidSave(e: React.FormEvent) {
    e.preventDefault(); setVapidErr(''); setVapidMsg(''); setVapidSaving(true);
    try {
      await saveAndRestart(vapid, () => setVapidMsg('Saved — restarting API…'));
    } catch (err: unknown) { setVapidErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setVapidSaving(false); }
  }

  async function handleFlagsSave(e: React.FormEvent) {
    e.preventDefault(); setFlagsErr(''); setFlagsMsg(''); setFlagsSaving(true);
    try {
      await saveAndRestart(flags, () => setFlagsMsg('Saved — restarting API…'));
    } catch (err: unknown) { setFlagsErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setFlagsSaving(false); }
  }

  async function generateJwtSecret() {
    const arr = new Uint8Array(64);
    crypto.getRandomValues(arr);
    const hex = Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
    setSec({ JWT_SECRET: hex });
  }

  async function handlePaySave(e: React.FormEvent) {
    e.preventDefault(); setPayErr(''); setPayMsg(''); setPaySaving(true);
    try {
      // Always include PAYMENT_PROVIDER so switching back to mock is persisted
      const vars: Record<string, string> = { PAYMENT_PROVIDER: pay.PAYMENT_PROVIDER };
      if (pay.MOCK_WEBHOOK_SECRET)      vars.MOCK_WEBHOOK_SECRET      = pay.MOCK_WEBHOOK_SECRET;
      if (pay.HITPAY_API_KEY)           vars.HITPAY_API_KEY           = pay.HITPAY_API_KEY;
      if (pay.HITPAY_WEBHOOK_SALT)      vars.HITPAY_WEBHOOK_SALT      = pay.HITPAY_WEBHOOK_SALT;
      if (pay.HITPAY_FEE_PERCENT)       vars.HITPAY_FEE_PERCENT       = pay.HITPAY_FEE_PERCENT;
      if (pay.HITPAY_FEE_FIXED_CENTS)   vars.HITPAY_FEE_FIXED_CENTS   = pay.HITPAY_FEE_FIXED_CENTS;
      if (pay.STRIPE_SECRET_KEY)        vars.STRIPE_SECRET_KEY        = pay.STRIPE_SECRET_KEY;
      if (pay.STRIPE_WEBHOOK_SECRET)    vars.STRIPE_WEBHOOK_SECRET    = pay.STRIPE_WEBHOOK_SECRET;
      if (pay.STRIPE_FEE_PERCENT)       vars.STRIPE_FEE_PERCENT       = pay.STRIPE_FEE_PERCENT;
      if (pay.STRIPE_FEE_FIXED_CENTS)   vars.STRIPE_FEE_FIXED_CENTS   = pay.STRIPE_FEE_FIXED_CENTS;
      if (pay.XENDIT_SECRET_KEY)        vars.XENDIT_SECRET_KEY        = pay.XENDIT_SECRET_KEY;
      if (pay.XENDIT_WEBHOOK_TOKEN)     vars.XENDIT_WEBHOOK_TOKEN     = pay.XENDIT_WEBHOOK_TOKEN;
      // Always save redirect URL so it persists even if empty (uses default in provider)
      vars.XENDIT_REDIRECT_URL = pay.XENDIT_REDIRECT_URL || 'https://myluckywheels.com/dashboard/tickets?payment=success';
      await saveAndRestart(vars, () => setPayMsg('Saved — restarting API…'));
    } catch (err: unknown) { setPayErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setPaySaving(false); }
  }

  const webhookUrl = `${BASE}/orders/webhook/${pay.PAYMENT_PROVIDER === 'mock' ? 'mock' : pay.PAYMENT_PROVIDER}`;

  async function handleSlotTtlSave(e: React.FormEvent) {
    e.preventDefault(); setSlotTtlErr(''); setSlotTtlMsg(''); setSlotTtlSaving(true);
    const mins = parseInt(slotTtlMinutes, 10);
    if (isNaN(mins) || mins < 1 || mins > 60) { setSlotTtlErr('Must be between 1 and 60 minutes'); setSlotTtlSaving(false); return; }
    try {
      await adminApi.saveEnvVars({ SLOT_TTL_SECONDS: String(mins * 60) });
      setSlotTtlMsg(`Saved — slots now held for ${mins} minute${mins !== 1 ? 's' : ''}. Takes effect on next reservation.`);
    } catch (err: unknown) { setSlotTtlErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setSlotTtlSaving(false); }
  }

  const rawToken = tokenStore.getAccess();
  const decoded = rawToken ? decodeJwt(rawToken) : null;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your profile and platform configuration</p>
      </div>

      {/* Session Token Inspector */}
      <Card icon={KeyRound} title="Session Token Inspector">
        {decoded ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2">
              {([
                { label: 'User ID',   value: String(decoded.sub ?? '—') },
                { label: 'Email',     value: String(decoded.email ?? '—') },
                { label: 'Phone',     value: user?.phone ?? '—' },
                { label: 'Role',      value: String(decoded.role ?? '—') },
                { label: 'Issued',    value: decoded.iat ? new Date((decoded.iat as number) * 1000).toLocaleString() : '—' },
                { label: 'Expires',   value: decoded.exp ? new Date((decoded.exp as number) * 1000).toLocaleString() : '—' },
              ] as { label: string; value: string }[]).map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                  <span className="text-xs text-gray-500 w-20 flex-shrink-0">{label}</span>
                  <span className="text-xs font-mono text-white truncate flex-1 text-right">{value}</span>
                </div>
              ))}
            </div>
            <details className="group">
              <summary className="text-xs text-indigo-400 cursor-pointer hover:text-indigo-300 select-none">Raw token payload ▾</summary>
              <pre className="mt-2 text-[11px] font-mono text-gray-400 bg-gray-800 border border-gray-700 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">{JSON.stringify(decoded, null, 2)}</pre>
            </details>
          </div>
        ) : (
          <p className="text-xs text-gray-500">No active session token found.</p>
        )}
      </Card>

      {/* Env load error banner */}
      {envLoadErr && isFullAdmin && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium bg-red-500/10 border-red-500/30 text-red-400">
          ⚠️ Could not load env vars: {envLoadErr}
        </div>
      )}

      {!isFullAdmin && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium bg-amber-500/10 border-amber-500/30 text-amber-400">
          🔒 Environment configuration is only accessible to full Admins.
        </div>
      )}

      {/* Restart status banner */}
      {(restarting || restartMsg) && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
          restarting
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            : restartMsg.includes('✅')
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            : 'bg-red-500/10 border-red-500/30 text-red-400'
        }`}>
          {restarting
            ? <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0" />
            : <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          }
          {restartMsg}
        </div>
      )}

      {/* Profile */}
      <Card icon={User} title="Admin Profile">
        <form onSubmit={handleProfileSave} className="space-y-4">
          {profileErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{profileErr}</p>}
          {profileMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{profileMsg}</p>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input required value={profile.name} onChange={(e) => setProfile((f) => ({ ...f, name: e.target.value }))}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={profile.phone} onChange={(e) => setProfile((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+63 9XX XXX XXXX"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div className="col-span-2">
              <label className={labelCls}>Email</label>
              <input value={user?.email ?? ''} disabled className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={profileSaving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {profileSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save Profile
            </button>
          </div>
        </form>
      </Card>

      {/* Email verification */}
      <Card icon={Mail} title="Email Verification">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-300">{user?.email}</p>
            {user?.isEmailVerified
              ? <p className="text-xs text-emerald-400 flex items-center gap-1 mt-1"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</p>
              : <p className="text-xs text-amber-400 mt-1">⚠️ Not verified</p>}
            {verifyMsg && <p className="text-xs text-indigo-400 mt-1">{verifyMsg}</p>}
          </div>
          {!user?.isEmailVerified && (
            <button onClick={handleResendVerification} disabled={verifyLoading}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg transition-colors disabled:opacity-60">
              {verifyLoading && <Loader2 className="w-3 h-3 animate-spin" />} Resend
            </button>
          )}
        </div>
      </Card>

      {/* Change password */}
      <Card icon={Lock} title="Change Password">
        <form onSubmit={handlePasswordSave} className="space-y-4">
          {pwErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{pwErr}</p>}
          {pwMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">{pwMsg}</p>}
          <div>
            <label className={labelCls}>Current Password</label>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} required value={pw.current}
                onChange={(e) => setPw((f) => ({ ...f, current: e.target.value }))}
                placeholder="••••••••"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>New Password</label>
              <input type="password" required minLength={8} value={pw.next}
                onChange={(e) => setPw((f) => ({ ...f, next: e.target.value }))}
                placeholder="Min. 8 characters"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
            <div>
              <label className={labelCls}>Confirm Password</label>
              <input type="password" required value={pw.confirm}
                onChange={(e) => setPw((f) => ({ ...f, confirm: e.target.value }))}
                placeholder="Repeat password"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={pwSaving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {pwSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />} Update Password
            </button>
          </div>
        </form>
      </Card>

      {/* Cloudflare R2 */}
      {isFullAdmin && <Card icon={Cloud} title="Cloudflare R2 Storage">
        <form onSubmit={handleR2Save} className="space-y-4">
          {r2Err && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{r2Err}</p>}
          {r2Msg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{r2Msg}</p>}
          <EnvField label="Account ID" envKey="R2_ACCOUNT_ID" value={r2.R2_ACCOUNT_ID} onChange={(v) => setR2((f) => ({ ...f, R2_ACCOUNT_ID: v }))} />
          <EnvField label="Bucket Name" envKey="R2_BUCKET" value={r2.R2_BUCKET} onChange={(v) => setR2((f) => ({ ...f, R2_BUCKET: v }))} />
          <EnvField label="Access Key ID" envKey="R2_ACCESS_KEY_ID" value={r2.R2_ACCESS_KEY_ID} onChange={(v) => setR2((f) => ({ ...f, R2_ACCESS_KEY_ID: v }))} secret />
          <EnvField label="Secret Access Key" envKey="R2_SECRET_ACCESS_KEY" value={r2.R2_SECRET_ACCESS_KEY} onChange={(v) => setR2((f) => ({ ...f, R2_SECRET_ACCESS_KEY: v }))} secret />
          <EnvField label="Public URL" envKey="R2_PUBLIC_URL" value={r2.R2_PUBLIC_URL} onChange={(v) => setR2((f) => ({ ...f, R2_PUBLIC_URL: v }))} />
          <div className="flex items-center justify-between pt-1">
            <a href="https://dash.cloudflare.com/?to=/:account/r2" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Cloudflare R2 Dashboard
            </a>
            <button type="submit" disabled={r2Saving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {r2Saving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* Payment Gateway */}
      {isFullAdmin && <Card icon={CreditCard} title="Payment Gateway">
        <form onSubmit={handlePaySave} className="space-y-4">
          {payErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{payErr}</p>}
          {payMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{payMsg}</p>}

          <div>
            <label className={labelCls}>Webhook URL (read-only)</label>
            <div className="flex gap-2">
              <input readOnly value={webhookUrl} className={`${inputCls} text-gray-500`} />
              <CopyButton value={webhookUrl} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Payment Provider</label>
            <select value={pay.PAYMENT_PROVIDER} onChange={(e) => setPay((f) => ({ ...f, PAYMENT_PROVIDER: e.target.value }))}
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition">
              <option value="mock">Mock (testing)</option>
              <option value="hitpay">HitPay</option>
              <option value="stripe">Stripe</option>
              <option value="xendit">Xendit</option>
            </select>
          </div>

          <EnvField label="Webhook Secret" envKey="MOCK_WEBHOOK_SECRET" value={pay.MOCK_WEBHOOK_SECRET} onChange={(v) => setPay((f) => ({ ...f, MOCK_WEBHOOK_SECRET: v }))} secret />

          {pay.PAYMENT_PROVIDER === 'hitpay' && (
            <>
              <EnvField label="HitPay API Key" envKey="HITPAY_API_KEY" value={pay.HITPAY_API_KEY} onChange={(v) => setPay((f) => ({ ...f, HITPAY_API_KEY: v }))} secret />
              <EnvField label="HitPay Webhook Salt" envKey="HITPAY_WEBHOOK_SALT" value={pay.HITPAY_WEBHOOK_SALT} onChange={(v) => setPay((f) => ({ ...f, HITPAY_WEBHOOK_SALT: v }))} secret />
              <div className="grid grid-cols-2 gap-4">
                <EnvField label="Fee % (e.g. 3.4)" envKey="HITPAY_FEE_PERCENT" value={pay.HITPAY_FEE_PERCENT} onChange={(v) => setPay((f) => ({ ...f, HITPAY_FEE_PERCENT: v }))} />
                <EnvField label="Fixed fee (cents, e.g. 1500=₱15)" envKey="HITPAY_FEE_FIXED_CENTS" value={pay.HITPAY_FEE_FIXED_CENTS} onChange={(v) => setPay((f) => ({ ...f, HITPAY_FEE_FIXED_CENTS: v }))} />
              </div>
              <p className="text-xs text-gray-500">HitPay PH standard: 3.4% + ₱15 per transaction (cards). GCash/Maya: 2.5% + ₱0. Set fixed fee to 0 for wallet methods.</p>
            </>
          )}

          {pay.PAYMENT_PROVIDER === 'stripe' && (
            <>
              <EnvField label="Stripe Secret Key" envKey="STRIPE_SECRET_KEY" value={pay.STRIPE_SECRET_KEY} onChange={(v) => setPay((f) => ({ ...f, STRIPE_SECRET_KEY: v }))} secret />
              <EnvField label="Stripe Webhook Secret" envKey="STRIPE_WEBHOOK_SECRET" value={pay.STRIPE_WEBHOOK_SECRET} onChange={(v) => setPay((f) => ({ ...f, STRIPE_WEBHOOK_SECRET: v }))} secret />
              <div className="grid grid-cols-2 gap-4">
                <EnvField label="Fee % (e.g. 3.4)" envKey="STRIPE_FEE_PERCENT" value={pay.STRIPE_FEE_PERCENT} onChange={(v) => setPay((f) => ({ ...f, STRIPE_FEE_PERCENT: v }))} />
                <EnvField label="Fixed fee (cents, e.g. 1500=₱15)" envKey="STRIPE_FEE_FIXED_CENTS" value={pay.STRIPE_FEE_FIXED_CENTS} onChange={(v) => setPay((f) => ({ ...f, STRIPE_FEE_FIXED_CENTS: v }))} />
              </div>
            </>
          )}

          {pay.PAYMENT_PROVIDER === 'xendit' && (
            <>
              <EnvField label="Xendit Secret Key" envKey="XENDIT_SECRET_KEY" value={pay.XENDIT_SECRET_KEY} onChange={(v) => setPay((f) => ({ ...f, XENDIT_SECRET_KEY: v }))} secret />
              <EnvField label="Xendit Webhook Token" envKey="XENDIT_WEBHOOK_TOKEN" value={pay.XENDIT_WEBHOOK_TOKEN} onChange={(v) => setPay((f) => ({ ...f, XENDIT_WEBHOOK_TOKEN: v }))} secret />
              <EnvField label="Redirect URL" envKey="XENDIT_REDIRECT_URL" value={pay.XENDIT_REDIRECT_URL} onChange={(v) => setPay((f) => ({ ...f, XENDIT_REDIRECT_URL: v }))} />
              <p className="text-xs text-gray-500">Xendit PH standard: 2.5% GCash/Maya, 3.5% + ₱15 cards. Webhook token is found in Xendit Dashboard → Developers → Webhooks.</p>
            </>
          )}

          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-2">
              <a href="https://hitpay.com/docs" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> HitPay</a>
              <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Stripe</a>
              <a href="https://dashboard.xendit.co/settings/developers" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Xendit</a>
            </div>
            <button type="submit" disabled={paySaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {paySaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* Firebase */}
      {isFullAdmin && <Card icon={Flame} title="Firebase Authentication (OTP)">
        {/* Live status badge */}
        <div className="flex items-center gap-3 mb-5 p-3 rounded-lg border bg-gray-800/50 border-gray-700">
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
            fbStatus === null ? 'bg-gray-600 animate-pulse' :
            fbStatus.configured ? 'bg-emerald-500 shadow-[0_0_6px_#10b981]' : 'bg-red-500'
          }`} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white">
              {fbStatus === null ? 'Checking status…' :
               fbStatus.configured ? 'Firebase Admin SDK — Connected' : 'Firebase Admin SDK — Not configured'}
            </p>
            {fbStatus?.projectId && (
              <p className="text-xs text-gray-500 font-mono truncate">Project: {fbStatus.projectId}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => authApi.getFirebaseStatus().then(setFbStatus).catch(() => {})}
            className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-colors"
            title="Refresh status"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Static instructions — keys must be set in .env on the server */}
        <div className="space-y-4 text-xs text-gray-400">
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
            <p className="text-amber-300 font-semibold text-sm">Firebase keys must be set directly in <code className="font-mono">/opt/bys/.env</code></p>
            <p className="text-amber-400/70 leading-relaxed">
              <code className="text-gray-300">NEXT_PUBLIC_FIREBASE_*</code> keys are baked into the Next.js bundle at build time.
              Setting them here will not take effect until the web container is rebuilt.
              Edit the <code className="text-gray-300">.env</code> file on the server directly, then redeploy.
            </p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-3">
            <p className="text-gray-300 font-semibold">Required keys in <code className="font-mono text-indigo-400">/opt/bys/.env</code></p>
            <div className="space-y-1 font-mono text-[11px] text-gray-400 leading-relaxed">
              {[
                '# Firebase Admin SDK (server-side)',
                'FIREBASE_PROJECT_ID=your-project-id',
                'FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com',
                'FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"',
                '',
                '# Firebase Web SDK (client-side — requires web rebuild)',
                'NEXT_PUBLIC_FIREBASE_API_KEY=AIza...',
                'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com',
                'NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id',
                'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com',
                'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789',
                'NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123',
              ].map((line, i) => (
                <div key={i} className={line === '' ? 'h-2' : line.startsWith('#') ? 'text-gray-600' : ''}>{line}</div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-2">
            <p className="text-gray-300 font-semibold">Deploy commands after editing .env</p>
            <div className="space-y-1 font-mono text-[11px] text-gray-400">
              <p className="text-gray-600"># Admin SDK only (API restart):</p>
              <p>docker compose -f /opt/bys/docker-compose.prod.yml up -d --no-deps api</p>
              <p className="text-gray-600 mt-2"># Web SDK (requires full web rebuild):</p>
              <p>docker compose -f /opt/bys/docker-compose.prod.yml build --no-cache web</p>
              <p>docker compose -f /opt/bys/docker-compose.prod.yml up -d --no-deps web</p>
            </div>
          </div>

          <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-colors">
            <ExternalLink className="w-3.5 h-3.5" /> Firebase Console
          </a>
        </div>
      </Card>}

      {/* Slot Hold Duration */}
      {isFullAdmin && <Card icon={Timer} title="Slot Hold Duration">
        <form onSubmit={handleSlotTtlSave} className="space-y-4">
          {slotTtlErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{slotTtlErr}</p>}
          {slotTtlMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{slotTtlMsg}</p>}
          <p className="text-xs text-gray-400">How long a selected slot is exclusively held for a user before it is released back to the pool.</p>
          <div className="flex items-center gap-3">
            <div className="w-32">
              <label className={labelCls}>Minutes (1–60)</label>
              <input
                type="number" min={1} max={60} required
                value={slotTtlMinutes}
                onChange={(e) => setSlotTtlMinutes(e.target.value)}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
            <div className="pt-5 text-xs text-gray-500">
              = {isNaN(parseInt(slotTtlMinutes)) ? '—' : parseInt(slotTtlMinutes) * 60} seconds
              <code className="ml-2 text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded">SLOT_TTL_SECONDS</code>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={slotTtlSaving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {slotTtlSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
            </button>
          </div>
        </form>
      </Card>}

      {/* Email / SMTP */}
      {isFullAdmin && <Card icon={Mail} title="Email (SMTP)">
        <form onSubmit={handleSmtpSave} className="space-y-4">
          {smtpErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{smtpErr}</p>}
          {smtpMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{smtpMsg}</p>}
          <div className="grid grid-cols-2 gap-4">
            <EnvField label="SMTP Host" envKey="SMTP_HOST" value={smtp.SMTP_HOST} onChange={(v) => setSmtp((f) => ({ ...f, SMTP_HOST: v }))} />
            <EnvField label="SMTP Port" envKey="SMTP_PORT" value={smtp.SMTP_PORT} onChange={(v) => setSmtp((f) => ({ ...f, SMTP_PORT: v }))} />
          </div>
          <EnvField label="SMTP User" envKey="SMTP_USER" value={smtp.SMTP_USER} onChange={(v) => setSmtp((f) => ({ ...f, SMTP_USER: v }))} />
          <EnvField label="SMTP Password" envKey="SMTP_PASS" value={smtp.SMTP_PASS} onChange={(v) => setSmtp((f) => ({ ...f, SMTP_PASS: v }))} secret />
          <EnvField label="From Address" envKey="SMTP_FROM" value={smtp.SMTP_FROM} onChange={(v) => setSmtp((f) => ({ ...f, SMTP_FROM: v }))} />
          <p className="text-xs text-gray-500">For Resend: host = <code className="text-gray-400">smtp.resend.com</code>, port = <code className="text-gray-400">465</code>, user = <code className="text-gray-400">resend</code>, pass = your API key.</p>
          <div className="flex justify-end">
            <button type="submit" disabled={smtpSaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {smtpSaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* JWT Secret */}
      {isFullAdmin && <Card icon={ShieldCheck} title="Security — JWT Secret">
        <form onSubmit={handleSecSave} className="space-y-4">
          {secErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{secErr}</p>}
          {secMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{secMsg}</p>}
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-400">
            ⚠️ Rotating the JWT secret will immediately sign out all logged-in users.
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <EnvField label="JWT Secret" envKey="JWT_SECRET" value={sec.JWT_SECRET} onChange={(v) => setSec({ JWT_SECRET: v })} secret />
            </div>
            <button type="button" onClick={generateJwtSecret}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors mb-0.5">
              <RotateCcw className="w-3.5 h-3.5" /> Generate
            </button>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={secSaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {secSaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* Push Notifications / VAPID */}
      {isFullAdmin && <Card icon={Bell} title="Push Notifications (VAPID)">
        <form onSubmit={handleVapidSave} className="space-y-4">
          {vapidErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{vapidErr}</p>}
          {vapidMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{vapidMsg}</p>}
          <EnvField label="VAPID Subject (mailto:)" envKey="VAPID_SUBJECT" value={vapid.VAPID_SUBJECT} onChange={(v) => setVapid((f) => ({ ...f, VAPID_SUBJECT: v }))} />
          <EnvField label="VAPID Public Key" envKey="VAPID_PUBLIC_KEY" value={vapid.VAPID_PUBLIC_KEY} onChange={(v) => setVapid((f) => ({ ...f, VAPID_PUBLIC_KEY: v }))} />
          <EnvField label="VAPID Private Key" envKey="VAPID_PRIVATE_KEY" value={vapid.VAPID_PRIVATE_KEY} onChange={(v) => setVapid((f) => ({ ...f, VAPID_PRIVATE_KEY: v }))} secret />
          <p className="text-xs text-gray-500">Generate keys with: <code className="text-gray-400">npx web-push generate-vapid-keys</code></p>
          <div className="flex justify-end">
            <button type="submit" disabled={vapidSaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {vapidSaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* Runtime Flags */}
      {isFullAdmin && <Card icon={Globe} title="Runtime Flags">
        <form onSubmit={handleFlagsSave} className="space-y-4">
          {flagsErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{flagsErr}</p>}
          {flagsMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{flagsMsg}</p>}
          <div>
            <label className={labelCls}>NODE_ENV</label>
            <code className="text-xs text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded ml-2">NODE_ENV</code>
            <select value={flags.NODE_ENV} onChange={(e) => setFlags((f) => ({ ...f, NODE_ENV: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
              <option value="production">production</option>
              <option value="development">development</option>
              <option value="test">test</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Arena Sandbox Seed</label>
            <code className="text-xs text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded ml-2">ARENA_SANDBOX_SEED_ENABLED</code>
            <select value={flags.ARENA_SANDBOX_SEED_ENABLED} onChange={(e) => setFlags((f) => ({ ...f, ARENA_SANDBOX_SEED_ENABLED: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
              <option value="false">false — disabled (production default)</option>
              <option value="true">true — enabled (dev/test only)</option>
            </select>
          </div>
          <EnvField label="API URL (baked into web bundle)" envKey="NEXT_PUBLIC_API_URL" value={flags.NEXT_PUBLIC_API_URL} onChange={(v) => setFlags((f) => ({ ...f, NEXT_PUBLIC_API_URL: v }))} />
          <p className="text-xs text-gray-500">⚠️ <code className="text-gray-400">NEXT_PUBLIC_API_URL</code> is baked into the Next.js bundle at build time. Changing it here updates the .env file but requires a web container rebuild to take effect.</p>
          <div className="flex justify-end">
            <button type="submit" disabled={flagsSaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {flagsSaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>}

      {/* Platform config */}
      {isFullAdmin && <Card icon={Settings} title="Platform Configuration">
        <div className="space-y-3 text-xs text-gray-400">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Currency', value: 'PHP (₱)' },
              { label: 'Locale', value: 'en-PH' },
              { label: 'API URL', value: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api' },
              { label: 'Environment', value: process.env.NODE_ENV ?? 'production' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5">
                <p className="text-gray-500 text-xs mb-0.5">{label}</p>
                <p className="text-white text-xs font-mono truncate">{value}</p>
              </div>
            ))}
          </div>
          <p className="text-gray-600 text-xs">To change platform-level env vars, edit <code className="text-gray-400">/opt/bys/.env</code> on the VPS and rebuild.</p>
        </div>
      </Card>}
    </div>
  );
}
