'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  CreditCard, Save, Loader2, CheckCircle2, ExternalLink,
  RefreshCw, AlertTriangle, QrCode, Building2, Smartphone,
  TrendingUp, DollarSign, Activity, Eye, EyeOff, Copy, Check,
} from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';

// ── Xendit PH fee schedule ────────────────────────────────────────────────────
const XENDIT_METHODS = [
  {
    id: 'ewallet',
    icon: Smartphone,
    name: 'GCash / Maya / ShopeePay',
    desc: 'Digital wallets',
    feePercent: 2.5,
    feeFixed: 0,
    rule: 'Percent only',
    color: 'emerald',
    envPercent: 'XENDIT_FEE_PERCENT',
    envFixed:   'XENDIT_FEE_FIXED_CENTS',
    defaultPercent: '2.5',
    defaultFixed: '0',
  },
  {
    id: 'cards',
    icon: CreditCard,
    name: 'Credit / Debit Cards',
    desc: 'Visa, Mastercard, JCB',
    feePercent: 3.5,
    feeFixed: 15,
    rule: 'Percent + fixed',
    color: 'violet',
    envPercent: 'XENDIT_FEE_PERCENT',
    envFixed:   'XENDIT_FEE_FIXED_CENTS',
    defaultPercent: '3.5',
    defaultFixed: '1500',
  },
  {
    id: 'otc',
    icon: Building2,
    name: 'Over the Counter',
    desc: 'Indomaret, Alfamart, 7-Eleven',
    feePercent: 1.5,
    feeFixed: 30,
    rule: 'Whichever is higher',
    color: 'amber',
    envPercent: 'XENDIT_FEE_PERCENT',
    envFixed:   'XENDIT_FEE_FIXED_CENTS',
    defaultPercent: '1.5',
    defaultFixed: '3000',
  },
  {
    id: 'va',
    icon: QrCode,
    name: 'Virtual Account / QR',
    desc: 'Bank transfer via virtual account or QR code',
    feePercent: 1,
    feeFixed: 0,
    rule: 'Percent only',
    color: 'indigo',
    envPercent: 'XENDIT_FEE_PERCENT',
    envFixed:   'XENDIT_FEE_FIXED_CENTS',
    defaultPercent: '1',
    defaultFixed: '0',
  },
];

const COLOR_MAP: Record<string, { badge: string; icon: string; border: string; bg: string }> = {
  indigo:  { badge: 'bg-indigo-500/10 text-indigo-400 ring-indigo-500/30',  icon: 'text-indigo-400',  border: 'border-indigo-500/30',  bg: 'bg-indigo-500/5' },
  amber:   { badge: 'bg-amber-500/10 text-amber-400 ring-amber-500/30',    icon: 'text-amber-400',   border: 'border-amber-500/30',   bg: 'bg-amber-500/5' },
  violet:  { badge: 'bg-violet-500/10 text-violet-400 ring-violet-500/30', icon: 'text-violet-400',  border: 'border-violet-500/30',  bg: 'bg-violet-500/5' },
  emerald: { badge: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30', icon: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/5' },
};

function fmtPeso(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

function calcFee(subtotalCents: number, pct: number, fixedCents: number, rule: string): number {
  const pctFee = Math.round(subtotalCents * (pct / 100));
  if (rule === 'Whichever is higher') return Math.max(pctFee, fixedCents);
  if (rule === 'Percent only') return pctFee;
  return pctFee + fixedCents; // Percent + fixed
}

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="p-2 rounded-lg border border-gray-700 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors flex-shrink-0">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function SecretField({ label, envKey, value, onChange }: { label: string; envKey: string; value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold text-gray-400">{label}</label>
        <code className="text-xs text-indigo-400 bg-gray-800 border border-gray-700 px-1.5 py-0.5 rounded">{envKey}</code>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${envKey}`}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm font-mono placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10" />
          <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <CopyBtn value={value} />
      </div>
    </div>
  );
}

// ── Fee Method Card ───────────────────────────────────────────────────────────

function FeeMethodCard({ method, pctValue, fixedValue, onPctChange, onFixedChange }: {
  method: typeof XENDIT_METHODS[0];
  pctValue: string;
  fixedValue: string;
  onPctChange: (v: string) => void;
  onFixedChange: (v: string) => void;
}) {
  const c = COLOR_MAP[method.color];
  const Icon = method.icon;
  const pct = parseFloat(pctValue) || 0;
  const fixed = parseInt(fixedValue) || 0;

  // Example: ₱500 ticket
  const example500 = calcFee(50000, pct, fixed, method.rule);
  const example1000 = calcFee(100000, pct, fixed, method.rule);

  return (
    <div className={`border rounded-2xl overflow-hidden ${c.border} ${c.bg}`}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-800/50">
        <div className={`w-10 h-10 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${c.icon}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-sm">{method.name}</p>
          <p className="text-gray-500 text-xs truncate">{method.desc}</p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 flex-shrink-0 ${c.badge}`}>
          {method.feePercent}% {method.feeFixed > 0 ? `/ ₱${method.feeFixed}` : ''}
        </span>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Published rate info */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3 space-y-1">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Xendit Published Rate</p>
          <p className="text-white font-black text-lg">
            {method.feePercent}%{method.feeFixed > 0 ? ` or ₱${method.feeFixed}` : ''}
          </p>
          <p className="text-gray-500 text-xs">{method.rule}</p>
        </div>

        {/* Editable fee config */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5">
              Fee % <code className="text-indigo-400 ml-1">{method.envPercent}</code>
            </label>
            <input type="number" step="0.01" min="0" max="100" value={pctValue}
              onChange={(e) => onPctChange(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm text-center font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5">
              Min/Fixed (cents) <code className="text-indigo-400 ml-1">{method.envFixed}</code>
            </label>
            <input type="number" step="1" min="0" value={fixedValue}
              onChange={(e) => onFixedChange(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm text-center font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>

        {/* Live fee preview */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: '₱500 ticket', cents: 50000 },
            { label: '₱1,000 ticket', cents: 100000 },
          ].map(({ label, cents }) => {
            const fee = calcFee(cents, pct, fixed, method.rule);
            const total = cents + fee;
            return (
              <div key={label} className="bg-gray-900/60 border border-gray-800 rounded-xl px-3 py-2.5 text-center">
                <p className="text-gray-500 text-xs">{label}</p>
                <p className="text-white font-bold text-sm mt-0.5">{fmtPeso(fee)} fee</p>
                <p className="text-gray-600 text-xs">Total: {fmtPeso(total)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Fee Simulator ─────────────────────────────────────────────────────────────

function FeeSimulator({ fees }: { fees: Record<string, { pct: string; fixed: string }> }) {
  const [amount, setAmount] = useState('500');
  const amountCents = Math.round(parseFloat(amount || '0') * 100);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-800">
        <Activity className="w-5 h-5 text-indigo-400" />
        <h3 className="text-sm font-bold text-white">Fee Simulator</h3>
        <p className="text-xs text-gray-500 ml-auto">Enter ticket price to see fees per method</p>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-white font-bold text-lg">₱</span>
          <input type="number" min="0" step="0.01" value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div className="space-y-2">
          {XENDIT_METHODS.map((m) => {
            const c = COLOR_MAP[m.color];
            const Icon = m.icon;
            const f = fees[m.id];
            const pct = parseFloat(f?.pct || m.defaultPercent);
            const fixed = parseInt(f?.fixed || m.defaultFixed);
            const fee = calcFee(amountCents, pct, fixed, m.rule);
            const total = amountCents + fee;
            const effectivePct = amountCents > 0 ? ((fee / amountCents) * 100).toFixed(2) : '0.00';
            return (
              <div key={m.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${c.border} ${c.bg}`}>
                <Icon className={`w-4 h-4 flex-shrink-0 ${c.icon}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold">{m.name}</p>
                  <p className="text-gray-500 text-xs">{effectivePct}% effective rate</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`font-black text-base ${c.icon}`}>{fmtPeso(fee)}</p>
                  <p className="text-gray-500 text-xs">Total: {fmtPeso(total)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Stats Bar ─────────────────────────────────────────────────────────────────

function StatsBar({ stats }: { stats: { orders: number; revenueCents: number; ordersByStatus: Record<string, number> } | null }) {
  if (!stats) return null;
  const paid = stats.ordersByStatus['PAID'] ?? 0;
  const pending = stats.ordersByStatus['PENDING'] ?? 0;
  const failed = stats.ordersByStatus['FAILED'] ?? 0;
  const refunded = stats.ordersByStatus['REFUNDED'] ?? 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[
        { label: 'Total Revenue', value: fmtPeso(stats.revenueCents), icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
        { label: 'Paid Orders', value: paid.toLocaleString(), icon: CheckCircle2, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/30' },
        { label: 'Pending', value: pending.toLocaleString(), icon: Activity, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
        { label: 'Refunded', value: refunded.toLocaleString(), icon: RefreshCw, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
      ].map(({ label, value, icon: Icon, color, bg }) => (
        <div key={label} className={`border rounded-2xl px-4 py-4 ${bg}`}>
          <div className="flex items-center gap-2 mb-1">
            <Icon className={`w-4 h-4 ${color}`} />
            <p className="text-xs text-gray-500 font-medium">{label}</p>
          </div>
          <p className={`text-xl font-black ${color}`}>{value}</p>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminPaymentsPage() {
  const [stats, setStats] = useState<{ orders: number; revenueCents: number; ordersByStatus: Record<string, number>; rafflesByStatus: Record<string, number> } | null>(null);
  const [env, setEnv] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [restarting, setRestarting] = useState(false);
  const [provider, setProvider] = useState('xendit');

  const [fees, setFees] = useState<Record<string, { pct: string; fixed: string }>>(() =>
    Object.fromEntries(XENDIT_METHODS.map((m) => [m.id, { pct: m.defaultPercent, fixed: m.defaultFixed }]))
  );

  // Xendit credentials
  const [secretKey, setSecretKey] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [webhookToken, setWebhookToken] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');

  const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'https://bys.beegoo.app/api';

  const load = useCallback(async () => {
    try {
      const [s, e] = await Promise.all([adminApi.getStats(), adminApi.getEnvVars()]);
      setStats(s);
      setEnv(e);
      setProvider(e.PAYMENT_PROVIDER || 'xendit');
      setSecretKey(e.XENDIT_SECRET_KEY || '');
      setPublicKey(e.XENDIT_PUBLIC_KEY || '');
      setWebhookToken(e.XENDIT_WEBHOOK_TOKEN || '');
      setRedirectUrl(e.XENDIT_REDIRECT_URL || '');
      const fp = e.XENDIT_FEE_PERCENT || '3.5';
      const ff = e.XENDIT_FEE_FIXED_CENTS || '1500';
      setFees({
        ewallet: { pct: fp, fixed: ff },
        cards:   { pct: fp, fixed: ff },
        otc:     { pct: fp, fixed: ff },
        va:      { pct: fp, fixed: ff },
      });
    } catch { /* silent */ }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pollUntilOnline = useCallback(async () => {
    setRestarting(true);
    await new Promise((r) => setTimeout(r, 2000));
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`${BASE}/health`);
        if (res.ok) { setRestarting(false); return; }
      } catch { /* still down */ }
      await new Promise((r) => setTimeout(r, 1500));
    }
    setRestarting(false);
  }, [BASE]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setMsg(''); setSaving(true);
    try {
      const vars: Record<string, string> = { PAYMENT_PROVIDER: provider };
      if (secretKey)    vars.XENDIT_SECRET_KEY    = secretKey;
      if (publicKey)    vars.XENDIT_PUBLIC_KEY    = publicKey;
      if (webhookToken) vars.XENDIT_WEBHOOK_TOKEN = webhookToken;
      if (redirectUrl)  vars.XENDIT_REDIRECT_URL  = redirectUrl;
      const cardFee = fees['cards'];
      if (cardFee) {
        vars.XENDIT_FEE_PERCENT     = cardFee.pct;
        vars.XENDIT_FEE_FIXED_CENTS = cardFee.fixed;
      }

      await adminApi.saveEnvVars(vars);
      setMsg('Saved — restarting API…');
      try { await adminApi.restartApi(); } catch { /* process exits */ }
      await pollUntilOnline();
      setMsg('✅ Settings saved and API restarted');
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  const isLive = provider === 'xendit';

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-white">Payment Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Xendit integration · fee configuration · live stats</p>
        </div>
        <div className="flex items-center gap-2">
          {isLive && (
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> LIVE · XENDIT
            </span>
          )}
          {provider === 'mock' && (
            <span className="flex items-center gap-1.5 text-xs font-bold text-gray-400 bg-gray-800 border border-gray-700 px-3 py-1.5 rounded-full">
              🧪 MOCK
            </span>
          )}
          <button onClick={load} className="p-2 rounded-xl bg-gray-800 border border-gray-700 text-gray-400 hover:text-white transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <StatsBar stats={stats} />

      {/* Restart banner */}
      {(restarting || (msg && msg.includes('restart'))) && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm font-medium ${
          restarting ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        }`}>
          {restarting ? <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
          {restarting ? 'Restarting API — please wait…' : msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {err && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3">{err}</p>}
        {msg && !msg.includes('restart') && (
          <p className="text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-4 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {msg}
          </p>
        )}

        {/* Provider selector */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-800">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Payment Provider</h3>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'xendit', label: 'Xendit', desc: 'GCash, Maya, Cards, OTC, VA' },
                { value: 'mock',   label: 'Mock',   desc: 'Testing only — no real money' },
                { value: 'hitpay', label: 'HitPay', desc: 'Legacy — not recommended' },
              ].map((p) => (
                <button key={p.value} type="button" onClick={() => setProvider(p.value)}
                  className={`flex flex-col items-center gap-1 px-3 py-4 rounded-2xl border text-center transition-all touch-manipulation ${
                    provider === p.value
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                  }`}>
                  <span className="font-bold text-sm">{p.label}</span>
                  <span className={`text-xs leading-tight ${provider === p.value ? 'text-indigo-200' : 'text-gray-600'}`}>{p.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Xendit credentials */}
        {provider === 'xendit' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-800">
              <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center">
                <span className="text-blue-400 font-black text-xs">XD</span>
              </div>
              <h3 className="text-sm font-bold text-white">Xendit Credentials</h3>
              <a href="https://dashboard.xendit.co" target="_blank" rel="noopener noreferrer"
                className="ml-auto flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                <ExternalLink className="w-3.5 h-3.5" /> Dashboard
              </a>
            </div>
            <div className="p-4 space-y-4">
              <SecretField label="Secret Key" envKey="XENDIT_SECRET_KEY" value={secretKey} onChange={setSecretKey} />
              <SecretField label="Public Key" envKey="XENDIT_PUBLIC_KEY" value={publicKey} onChange={setPublicKey} />
              <SecretField label="Webhook Token" envKey="XENDIT_WEBHOOK_TOKEN" value={webhookToken} onChange={setWebhookToken} />
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">
                  Redirect URL <code className="text-blue-400 ml-1">XENDIT_REDIRECT_URL</code>
                </label>
                <div className="flex gap-2">
                  <input value={redirectUrl} onChange={(e) => setRedirectUrl(e.target.value)}
                    placeholder="https://myluckywheels.com/dashboard/tickets?payment=success"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm font-mono placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  <CopyBtn value={redirectUrl} />
                </div>
              </div>
              <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 space-y-1">
                <p className="text-xs font-semibold text-gray-400">Webhook URL <span className="text-gray-600">(set in Xendit dashboard)</span></p>
                <div className="flex gap-2 items-center">
                  <code className="text-xs text-blue-400 break-all flex-1">https://myluckywheels.com/api/orders/webhook/xendit</code>
                  <CopyBtn value="https://myluckywheels.com/api/orders/webhook/xendit" />
                </div>
              </div>
              <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-amber-300 text-xs leading-relaxed">
                  <strong>Live mode active.</strong> Real payments will be processed. Keys must be from the Xendit production dashboard.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Fee schedule */}
        {provider === 'xendit' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              <h3 className="text-base font-bold text-white">Fee Schedule</h3>
              <a href="https://www.xendit.co/en-ph/fees/" target="_blank" rel="noopener noreferrer"
                className="ml-auto flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300">
                <ExternalLink className="w-3.5 h-3.5" /> Xendit PH Pricing
              </a>
            </div>
            <p className="text-xs text-gray-500 -mt-2">
              Configure the fee passed to buyers. Values are read live — no rebuild needed.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {XENDIT_METHODS.map((m) => (
                <FeeMethodCard key={m.id} method={m}
                  pctValue={fees[m.id]?.pct ?? m.defaultPercent}
                  fixedValue={fees[m.id]?.fixed ?? m.defaultFixed}
                  onPctChange={(v) => setFees(f => ({ ...f, [m.id]: { ...f[m.id], pct: v } }))}
                  onFixedChange={(v) => setFees(f => ({ ...f, [m.id]: { ...f[m.id], fixed: v } }))}
                />
              ))}
            </div>
          </div>
        )}

        {/* Fee simulator */}
        {provider === 'xendit' && <FeeSimulator fees={fees} />}

        {/* Save button */}
        <div className="sticky bottom-4 z-10">
          <button type="submit" disabled={saving || restarting}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 active:bg-indigo-800 text-white font-black py-5 rounded-2xl transition-colors disabled:opacity-40 touch-manipulation text-base min-h-[64px] shadow-2xl shadow-indigo-500/30">
            {saving || restarting
              ? <><Loader2 className="w-5 h-5 animate-spin" /> {restarting ? 'Restarting API…' : 'Saving…'}</>
              : <><Save className="w-5 h-5" /> Save & Apply Payment Settings</>
            }
          </button>
        </div>
      </form>
    </div>
  );
}
