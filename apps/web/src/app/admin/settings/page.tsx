'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { adminApi } from '@/lib/auth/admin-api';
import {
  Eye, EyeOff, Save, Lock, User, CheckCircle2, Mail,
  Settings, CreditCard, Copy, ExternalLink, Cloud, Loader2, Check, RefreshCw, Flame, Upload,
} from 'lucide-react';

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

function ServiceAccountUpload({ onParsed }: {
  onParsed: (v: { FIREBASE_PROJECT_ID: string; FIREBASE_CLIENT_EMAIL: string; FIREBASE_PRIVATE_KEY: string }) => void;
}) {
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result as string);
        if (!json.project_id || !json.client_email || !json.private_key) {
          setStatus('err'); setMsg('Invalid service account JSON — missing required fields.');
          return;
        }
        onParsed({
          FIREBASE_PROJECT_ID:   json.project_id,
          FIREBASE_CLIENT_EMAIL: json.client_email,
          FIREBASE_PRIVATE_KEY:  json.private_key,
        });
        setStatus('ok'); setMsg(`Loaded: ${json.project_id}`);
      } catch {
        setStatus('err'); setMsg('Could not parse JSON file.');
      }
      // reset so same file can be re-uploaded
      if (ref.current) ref.current.value = '';
    };
    reader.readAsText(file);
  }

  return (
    <div>
      <input ref={ref} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-dashed border-indigo-500/50 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-400 hover:text-indigo-300 transition-colors w-full justify-center"
      >
        <Upload className="w-3.5 h-3.5" />
        Upload service-account.json — auto-fill fields below
      </button>
      {status === 'ok' && (
        <p className="text-xs text-emerald-400 flex items-center gap-1.5 mt-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> {msg}
        </p>
      )}
      {status === 'err' && (
        <p className="text-xs text-red-400 mt-1.5">{msg}</p>
      )}
    </div>
  );
}

export default function AdminSettingsPage() {
  const { user, refreshUser, logout } = useAuth();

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

  useEffect(() => {
    adminApi.getEnvVars().then((env) => {
      setR2((f) => ({
        R2_ACCOUNT_ID:      env.R2_ACCOUNT_ID      || f.R2_ACCOUNT_ID,
        R2_BUCKET:          env.R2_BUCKET          || f.R2_BUCKET,
        R2_ACCESS_KEY_ID:   env.R2_ACCESS_KEY_ID   || f.R2_ACCESS_KEY_ID,
        R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY || f.R2_SECRET_ACCESS_KEY,
        R2_PUBLIC_URL:      env.R2_PUBLIC_URL      || f.R2_PUBLIC_URL,
      }));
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
      }));
      setFb((f) => ({
        FIREBASE_PROJECT_ID:   env.FIREBASE_PROJECT_ID   || f.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: env.FIREBASE_CLIENT_EMAIL || f.FIREBASE_CLIENT_EMAIL,
        FIREBASE_PRIVATE_KEY:  env.FIREBASE_PRIVATE_KEY  || f.FIREBASE_PRIVATE_KEY,
        NEXT_PUBLIC_FIREBASE_API_KEY:            env.NEXT_PUBLIC_FIREBASE_API_KEY            || f.NEXT_PUBLIC_FIREBASE_API_KEY,
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:        env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN        || f.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID:         env.NEXT_PUBLIC_FIREBASE_PROJECT_ID         || f.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:     env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET     || f.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || f.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        NEXT_PUBLIC_FIREBASE_APP_ID:             env.NEXT_PUBLIC_FIREBASE_APP_ID             || f.NEXT_PUBLIC_FIREBASE_APP_ID,
      }));
    }).catch(() => {});
    authApi.getFirebaseStatus().then(setFbStatus).catch(() => {});
  }, []);

  // Payment env vars
  const [pay, setPay] = useState({
    MOCK_WEBHOOK_SECRET: '', PAYMENT_PROVIDER: 'mock',
    HITPAY_API_KEY: '', HITPAY_WEBHOOK_SALT: '',
    STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
    HITPAY_FEE_PERCENT: '3.4', HITPAY_FEE_FIXED_CENTS: '1500',
    STRIPE_FEE_PERCENT: '3.4', STRIPE_FEE_FIXED_CENTS: '1500',
  });
  const [paySaving, setPaySaving] = useState(false);
  const [payMsg, setPayMsg] = useState('');
  const [payErr, setPayErr] = useState('');

  // Firebase Admin SDK env vars
  const [fb, setFb] = useState({
    FIREBASE_PROJECT_ID: '', FIREBASE_CLIENT_EMAIL: '', FIREBASE_PRIVATE_KEY: '',
    NEXT_PUBLIC_FIREBASE_API_KEY: '', NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: '',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: '', NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: '',
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '', NEXT_PUBLIC_FIREBASE_APP_ID: '',
  });
  const [fbSaving, setFbSaving] = useState(false);
  const [fbMsg, setFbMsg] = useState('');
  const [fbErr, setFbErr] = useState('');
  const [fbStatus, setFbStatus] = useState<{ configured: boolean; projectId: string | null } | null>(null);
  const [fbRebuilding, setFbRebuilding] = useState(false);
  const [fbRebuildMsg, setFbRebuildMsg] = useState('');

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

  async function handlePaySave(e: React.FormEvent) {
    e.preventDefault(); setPayErr(''); setPayMsg(''); setPaySaving(true);
    try {
      await saveAndRestart(pay, () => setPayMsg('Saved — restarting API…'));
    } catch (err: unknown) { setPayErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setPaySaving(false); }
  }

  async function handleFbSave(e: React.FormEvent) {
    e.preventDefault(); setFbErr(''); setFbMsg(''); setFbSaving(true);
    try {
      // Save all keys to .env
      await adminApi.saveEnvVars(fb);
      setFbMsg('Saved — restarting API…');
      // Restart API so server-side Firebase Admin SDK picks up new keys
      try { await adminApi.restartApi(); } catch { /* process exits */ }
      await pollUntilOnline();
      const status = await authApi.getFirebaseStatus().catch(() => null);
      if (status) setFbStatus(status);
      setFbMsg('API keys applied ✅ — click "Rebuild Web" to apply Web SDK keys.');
    } catch (err: unknown) { setFbErr(err instanceof Error ? err.message : 'Failed'); }
    finally { setFbSaving(false); }
  }

  async function handleFbRebuildWeb() {
    setFbRebuildMsg(''); setFbRebuilding(true);
    try {
      await adminApi.rebuildWeb();
      setFbRebuildMsg('Web rebuild started — this takes ~2 min. Refresh the site when done.');
    } catch (err: unknown) {
      setFbRebuildMsg(err instanceof Error ? err.message : 'Rebuild failed');
    } finally { setFbRebuilding(false); }
  }

  const webhookUrl = `${BASE}/orders/webhook/${pay.PAYMENT_PROVIDER === 'mock' ? 'mock' : pay.PAYMENT_PROVIDER}`;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your profile and platform configuration</p>
      </div>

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
      <Card icon={Cloud} title="Cloudflare R2 Storage">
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
      </Card>

      {/* Payment Gateway */}
      <Card icon={CreditCard} title="Payment Gateway">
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

          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-2">
              <a href="https://hitpay.com/docs" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> HitPay</a>
              <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Stripe</a>
            </div>
            <button type="submit" disabled={paySaving || restarting} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {paySaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>

      {/* Firebase */}
      <Card icon={Flame} title="Firebase Authentication (OTP)">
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

        <form onSubmit={handleFbSave} className="space-y-5">
          {fbErr && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{fbErr}</p>}
          {fbMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{fbMsg}</p>}

          {/* ── Server-side keys ── */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-px flex-1 bg-gray-800" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Admin SDK — Server Side</span>
              <div className="h-px flex-1 bg-gray-800" />
            </div>
            <p className="text-xs text-gray-600">From Firebase Console → Project Settings → Service Accounts → Generate new private key</p>

            {/* JSON file upload */}
            <ServiceAccountUpload onParsed={(v) => setFb((f) => ({ ...f, ...v }))} />

            <EnvField label="Project ID" envKey="FIREBASE_PROJECT_ID"
              value={fb.FIREBASE_PROJECT_ID}
              onChange={(v) => setFb((f) => ({ ...f, FIREBASE_PROJECT_ID: v }))} />
            <EnvField label="Client Email" envKey="FIREBASE_CLIENT_EMAIL"
              value={fb.FIREBASE_CLIENT_EMAIL}
              onChange={(v) => setFb((f) => ({ ...f, FIREBASE_CLIENT_EMAIL: v }))} />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={labelCls}>Private Key</label>
                <code className="text-xs text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded">FIREBASE_PRIVATE_KEY</code>
              </div>
              <textarea
                rows={5}
                value={fb.FIREBASE_PRIVATE_KEY}
                onChange={(e) => setFb((f) => ({ ...f, FIREBASE_PRIVATE_KEY: e.target.value }))}
                placeholder={`-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0B...\n-----END PRIVATE KEY-----`}
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition font-mono resize-none"
              />
              <p className="text-xs text-gray-600 mt-1">Paste the full key including <code className="text-gray-500">-----BEGIN/END PRIVATE KEY-----</code> lines.</p>
            </div>
          </div>

          {/* ── Web SDK keys ── */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-px flex-1 bg-gray-800" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Web SDK — Client Side</span>
              <div className="h-px flex-1 bg-gray-800" />
            </div>
            <p className="text-xs text-gray-600">From Firebase Console → Project Settings → Your apps → Web app → SDK setup</p>
            <EnvField label="API Key" envKey="NEXT_PUBLIC_FIREBASE_API_KEY"
              value={fb.NEXT_PUBLIC_FIREBASE_API_KEY}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_API_KEY: v }))} secret />
            <EnvField label="Auth Domain" envKey="NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"
              value={fb.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: v }))} />
            <EnvField label="Project ID" envKey="NEXT_PUBLIC_FIREBASE_PROJECT_ID"
              value={fb.NEXT_PUBLIC_FIREBASE_PROJECT_ID}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_PROJECT_ID: v }))} />
            <EnvField label="Storage Bucket" envKey="NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"
              value={fb.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: v }))} />
            <EnvField label="Messaging Sender ID" envKey="NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"
              value={fb.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: v }))} />
            <EnvField label="App ID" envKey="NEXT_PUBLIC_FIREBASE_APP_ID"
              value={fb.NEXT_PUBLIC_FIREBASE_APP_ID}
              onChange={(v) => setFb((f) => ({ ...f, NEXT_PUBLIC_FIREBASE_APP_ID: v }))} />

            {/* Rebuild web banner */}
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 space-y-2">
              <p className="text-xs text-amber-300 font-semibold">Web SDK keys require a frontend rebuild</p>
              <p className="text-xs text-amber-400/70">After saving, click <strong>Rebuild Web</strong> to bake the new keys into the Next.js bundle. Takes ~2 minutes.</p>
              {fbRebuildMsg && (
                <p className={`text-xs font-medium ${
                  fbRebuildMsg.includes('started') ? 'text-indigo-400' : 'text-red-400'
                }`}>{fbRebuildMsg}</p>
              )}
              <button
                type="button"
                onClick={handleFbRebuildWeb}
                disabled={fbRebuilding || fbSaving}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg transition-colors disabled:opacity-60"
              >
                {fbRebuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                {fbRebuilding ? 'Rebuilding…' : 'Rebuild Web Container'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-gray-800">
            <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Firebase Console
            </a>
            <button type="submit" disabled={fbSaving || restarting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {fbSaving || restarting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {restarting ? 'Restarting…' : 'Save & Apply'}
            </button>
          </div>
        </form>
      </Card>

      {/* Platform config */}
      <Card icon={Settings} title="Platform Configuration">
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
      </Card>
    </div>
  );
}
