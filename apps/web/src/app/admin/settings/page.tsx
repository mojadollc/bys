'use client';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/auth/api';
import { Eye, EyeOff, Save, Lock, User, CheckCircle2, Mail, Settings, CreditCard, Copy, ExternalLink, Cloud } from 'lucide-react';
import { Loader2 } from 'lucide-react';

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
          <Icon className="w-4 h-4 text-indigo-600" />
        </div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

const inputCls = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition';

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

  // Verify email
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileErr(''); setProfileMsg('');
    setProfileSaving(true);
    try {
      await authApi.updateProfile({ name: profile.name, phone: profile.phone || undefined });
      await refreshUser();
      setProfileMsg('Profile updated successfully.');
    } catch (err: unknown) {
      setProfileErr(err instanceof Error ? err.message : 'Failed');
    } finally { setProfileSaving(false); }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    setPwErr(''); setPwMsg('');
    if (pw.next !== pw.confirm) { setPwErr('Passwords do not match'); return; }
    if (pw.next.length < 8) { setPwErr('Password must be at least 8 characters'); return; }
    setPwSaving(true);
    try {
      await authApi.changePassword(pw.current, pw.next);
      setPwMsg('Password changed. You will be signed out.');
      setPw({ current: '', next: '', confirm: '' });
      setTimeout(() => logout(), 2500);
    } catch (err: unknown) {
      setPwErr(err instanceof Error ? err.message : 'Failed');
    } finally { setPwSaving(false); }
  }

  async function handleResendVerification() {
    setVerifyLoading(true); setVerifyMsg('');
    try {
      await authApi.forgotPassword(user?.email ?? '');
      setVerifyMsg('Verification email sent. Check your inbox.');
    } catch { setVerifyMsg('Failed to send. Try again.'); }
    finally { setVerifyLoading(false); }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your admin profile and platform configuration</p>
      </div>

      {/* Profile */}
      <Section icon={User} title="Admin Profile">
        <form onSubmit={handleProfileSave} className="space-y-4">
          {profileErr && <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{profileErr}</div>}
          {profileMsg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{profileMsg}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input required value={profile.name} onChange={(e) => setProfile((f) => ({ ...f, name: e.target.value }))} className={inputCls} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input value={profile.phone} onChange={(e) => setProfile((f) => ({ ...f, phone: e.target.value }))} placeholder="+63 9XX XXX XXXX" className={inputCls} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input value={user?.email ?? ''} disabled className={`${inputCls} opacity-50 cursor-not-allowed`} />
              <p className="text-xs text-slate-400 mt-1">Email cannot be changed here.</p>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={profileSaving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {profileSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Profile
            </button>
          </div>
        </form>
      </Section>

      {/* Email verification */}
      <Section icon={Mail} title="Email Verification">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-700">{user?.email}</p>
            {user?.isEmailVerified ? (
              <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</p>
            ) : (
              <p className="text-xs text-amber-600 mt-1">⚠️ Not verified — some features may be restricted</p>
            )}
            {verifyMsg && <p className="text-xs text-indigo-600 mt-1">{verifyMsg}</p>}
          </div>
          {!user?.isEmailVerified && (
            <button onClick={handleResendVerification} disabled={verifyLoading} className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg transition-colors disabled:opacity-60">
              {verifyLoading && <Loader2 className="w-3 h-3 animate-spin" />}
              Resend Verification
            </button>
          )}
        </div>
      </Section>

      {/* Change password */}
      <Section icon={Lock} title="Change Password">
        <form onSubmit={handlePasswordSave} className="space-y-4">
          {pwErr && <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{pwErr}</div>}
          {pwMsg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg px-3 py-2 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" />{pwMsg}</div>}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} required value={pw.current}
                onChange={(e) => setPw((f) => ({ ...f, current: e.target.value }))}
                placeholder="••••••••" className={`${inputCls} pr-10`} />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
              <input type="password" required minLength={8} value={pw.next}
                onChange={(e) => setPw((f) => ({ ...f, next: e.target.value }))}
                placeholder="Min. 8 characters" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
              <input type="password" required value={pw.confirm}
                onChange={(e) => setPw((f) => ({ ...f, confirm: e.target.value }))}
                placeholder="Repeat password" className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={pwSaving} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
              {pwSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
              Update Password
            </button>
          </div>
        </form>
      </Section>

      {/* Cloudflare R2 Storage */}
      <Section icon={Cloud} title="Cloudflare R2 Storage">
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Environment Variables — set in <code className="normal-case font-mono bg-white border border-slate-200 px-1 rounded">/opt/bys/.env</code></p>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { key: 'R2_ACCOUNT_ID',       desc: 'Cloudflare Account ID — found in the right sidebar of your Cloudflare dashboard', required: true },
                { key: 'R2_BUCKET',           desc: 'R2 bucket name (e.g. bys-media)', required: true },
                { key: 'R2_ACCESS_KEY_ID',    desc: 'R2 API token Access Key ID — create under R2 → Manage API Tokens', required: true },
                { key: 'R2_SECRET_ACCESS_KEY',desc: 'R2 API token Secret Access Key', required: true },
                { key: 'R2_PUBLIC_URL',       desc: 'Public bucket URL e.g. https://pub-xxxx.r2.dev or your custom domain', required: true },
              ].map(({ key, desc, required }) => (
                <div key={key} className="flex items-start gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded">{key}</code>
                      {required && <span className="text-xs text-red-500 font-medium">required</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                  <button type="button" onClick={() => navigator.clipboard.writeText(key)}
                    className="flex-shrink-0 p-1.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors" title="Copy key name">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-800 space-y-1.5">
            <p className="font-semibold">Setup steps:</p>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>Go to Cloudflare Dashboard → R2 → Create bucket (name: <code className="bg-white px-1 rounded">bys-media</code>)</li>
              <li>Enable public access on the bucket → copy the public URL</li>
              <li>R2 → Manage API Tokens → Create token with <strong>Object Read & Write</strong> on your bucket</li>
              <li>Add all 5 vars to <code className="bg-white px-1 rounded">/opt/bys/.env</code> on the VPS</li>
              <li>Restart the API: <code className="bg-white px-1 rounded">docker compose -f docker-compose.prod.yml up -d --force-recreate api</code></li>
            </ol>
          </div>

          <div className="flex gap-2">
            <a href="https://dash.cloudflare.com/?to=/:account/r2" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Cloudflare R2 Dashboard
            </a>
            <a href="https://developers.cloudflare.com/r2/api/s3/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> R2 S3 API Docs
            </a>
          </div>
        </div>
      </Section>

      {/* Payment Gateway */}
      <Section icon={CreditCard} title="Payment Gateway">
        <div className="space-y-5">

          {/* Webhook URL */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Webhook Endpoint URL</label>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={`${process.env.NEXT_PUBLIC_API_URL ?? 'https://bys.beegoo.app/api'}/orders/webhook/mock`}
                className={`${inputCls} font-mono text-xs`}
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(`${process.env.NEXT_PUBLIC_API_URL ?? 'https://bys.beegoo.app/api'}/orders/webhook/mock`)}
                className="flex-shrink-0 p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
                title="Copy"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-1">Paste this URL into your payment provider's webhook settings.</p>
          </div>

          {/* Keys reference table */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Environment Variables — set on VPS in <code className="normal-case font-mono bg-white border border-slate-200 px-1 rounded">/opt/bys/.env</code></p>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { key: 'MOCK_WEBHOOK_SECRET',  desc: 'HMAC-SHA256 secret used to verify incoming webhook signatures', required: true },
                { key: 'PAYMENT_PROVIDER',     desc: 'Provider name: mock | hitpay | stripe (default: mock)', required: false },
                { key: 'HITPAY_API_KEY',       desc: 'HitPay live/test API key (when PAYMENT_PROVIDER=hitpay)', required: false },
                { key: 'HITPAY_WEBHOOK_SALT',  desc: 'HitPay webhook salt for HMAC verification', required: false },
                { key: 'STRIPE_SECRET_KEY',    desc: 'Stripe secret key sk_live_… or sk_test_… (when PAYMENT_PROVIDER=stripe)', required: false },
                { key: 'STRIPE_WEBHOOK_SECRET',desc: 'Stripe webhook signing secret whsec_… from Stripe dashboard', required: false },
              ].map(({ key, desc, required }) => (
                <div key={key} className="flex items-start gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded">{key}</code>
                      {required && <span className="text-xs text-red-500 font-medium">required</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(key)}
                    className="flex-shrink-0 p-1.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    title="Copy key name"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* How to apply */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-xs text-amber-800 space-y-2">
            <p className="font-semibold">How to apply changes on the VPS:</p>
            <pre className="bg-white border border-amber-200 rounded p-2 text-xs overflow-x-auto whitespace-pre-wrap">{'nano /opt/bys/.env\n# Add/update the keys above, then:\ndocker compose -f docker-compose.prod.yml up -d --force-recreate api'}</pre>
          </div>

          {/* Provider docs links */}
          <div className="flex flex-wrap gap-2">
            <a href="https://hitpay.com/docs" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> HitPay Docs
            </a>
            <a href="https://dashboard.stripe.com/webhooks" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Stripe Webhooks
            </a>
            <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Stripe API Keys
            </a>
          </div>
        </div>
      </Section>

      {/* Platform config */}
      <Section icon={Settings} title="Platform Configuration">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <input value="Philippine Peso (₱ PHP)" disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
              <p className="text-xs text-slate-400 mt-1">Set via <code className="bg-slate-100 px-1 rounded">CURRENCY</code> env var on the server.</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Locale</label>
              <input value="en-PH" disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700 mb-2">Environment Variables (set on VPS)</p>
            <p><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded">CURRENCY=PHP</code> — platform currency</p>
            <p><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded">NEXT_PUBLIC_API_URL</code> — API base URL</p>
            <p><code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded">JWT_SECRET</code> — JWT signing secret</p>
            <p className="pt-1 text-slate-400">Manage raffle slots & pricing in the <strong className="text-slate-600">Raffles</strong> section.</p>
          </div>
        </div>
      </Section>
    </div>
  );
}
