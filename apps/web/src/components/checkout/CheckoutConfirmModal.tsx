'use client';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ShoppingCart, Mail, User, Phone, ChevronRight, Ticket, Lock, Clock } from 'lucide-react';

interface Props {
  slots: number[];
  totalCents: number;
  defaultName: string;
  defaultEmail: string;
  defaultPhone?: string;
  raffleTitle?: string;
  isGuest?: boolean;
  secondsLeft?: number;
  onConfirm: (name: string, email: string, phone: string) => void;
  onClose: () => void;
  loading: boolean;
}

function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

function formatSeconds(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function CheckoutConfirmModal({
  slots, totalCents, defaultName, defaultEmail, defaultPhone = '',
  raffleTitle, isGuest, secondsLeft, onConfirm, onClose, loading,
}: Props) {
  const [name,  setName]  = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [mounted, setMounted] = useState(false);

  // Live countdown inside the modal
  const [localSeconds, setLocalSeconds] = useState(secondsLeft ?? 0);
  useEffect(() => {
    if (!secondsLeft) return;
    setLocalSeconds(secondsLeft);
    const t = setInterval(() => setLocalSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const isExpiring = localSeconds > 0 && localSeconds <= 30;
  const hasTimer   = localSeconds > 0;

  useEffect(() => {
    setMounted(true);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const inp = 'w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all';
  const needsDetails = isGuest;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n  = needsDetails ? name.trim()  : defaultName;
    const em = needsDetails ? email.trim() : defaultEmail;
    const ph = needsDetails ? phone.trim() : (defaultPhone ?? '');
    if (!n || !ph) return;
    onConfirm(n, em, ph);
  }

  if (!mounted) return null;

  return createPortal(
    /* Backdrop — sits above everything including navbar (z-[200]) */
    <div className="fixed inset-0 z-[200] flex flex-col justify-end sm:justify-center sm:items-center sm:p-4">
      {/* Dimmed backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet — on mobile slides up from bottom, on desktop centered card */}
      <div
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
        style={{
          /* Leave room for navbar (72px) on desktop; on mobile just cap at 92dvh */
          maxHeight: 'min(92dvh, calc(100dvh - 80px))',
        }}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Sticky header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-slate-900 font-bold text-sm">Confirm &amp; Pay</p>
              {raffleTitle && <p className="text-slate-400 text-xs truncate max-w-[200px]">{raffleTitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Timer badge in modal header */}
            {hasTimer && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
                style={isExpiring
                  ? { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }
                  : localSeconds > 60
                  ? { background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.25)' }
                  : { background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)' }
                }
              >
                <Clock
                  className={`w-3.5 h-3.5 ${isExpiring ? 'animate-pulse text-red-500' : localSeconds > 60 ? 'text-emerald-500' : 'text-amber-500'}`}
                />
                <span
                  className={`text-xs font-black tabular-nums ${
                    isExpiring ? 'text-red-500' : localSeconds > 60 ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {formatSeconds(localSeconds)}
                </span>
              </div>
            )}
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Expiry warning banner — shown when ≤30s left */}
        {isExpiring && (
          <div className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border-b border-red-100">
            <Clock className="w-3.5 h-3.5 text-red-500 animate-pulse flex-shrink-0" />
            <p className="text-red-600 text-xs font-semibold">
              ⚠️ Your slots expire in {formatSeconds(localSeconds)} — complete payment now!
            </p>
          </div>
        )}

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="px-5 pb-8 pt-5 space-y-5 overflow-y-auto flex-1 overscroll-contain">

          {/* Order summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Order Summary</p>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 bg-brand-500/10 text-brand-600 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border border-brand-500/20">
                  <Ticket className="w-3 h-3" />#{s}
                </span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200">
              <span className="text-slate-500 text-sm">{slots.length} ticket{slots.length > 1 ? 's' : ''}</span>
              <span className="text-slate-900 font-black text-lg">{fmt(totalCents)}</span>
            </div>
          </div>

          {/* Guest-only: collect name + phone (primary) + email (optional) */}
          {needsDetails && (
            <div className="space-y-3">
              <div>
                <p className="text-slate-700 text-sm font-semibold">Your details</p>
                <p className="text-slate-400 text-xs mt-0.5">
                  We&apos;ll send your ticket confirmation via push notification or email.
                </p>
              </div>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input required type="text" placeholder="Full name" value={name}
                  onChange={(e) => setName(e.target.value)} className={`${inp} pl-10`} autoFocus />
              </div>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input required type="tel" placeholder="Mobile number (e.g. 09171234567)" value={phone}
                  onChange={(e) => setPhone(e.target.value)} className={`${inp} pl-10`} />
              </div>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input type="email" placeholder="Email address (optional)" value={email}
                  onChange={(e) => setEmail(e.target.value)} className={`${inp} pl-10`} />
              </div>
              <div className="flex items-start gap-2.5 bg-brand-50 border border-brand-200 rounded-2xl px-4 py-3">
                <Phone className="w-4 h-4 text-brand-500 flex-shrink-0 mt-0.5" />
                <p className="text-slate-600 text-xs leading-relaxed">
                  <span className="font-semibold text-slate-700">A BYS account will be created automatically</span> after
                  payment. Your ticket details will be sent via push notification and email (if provided).
                </p>
              </div>
            </div>
          )}

          {/* Security note */}
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Lock className="w-3.5 h-3.5 flex-shrink-0" />
            Secured by HitPay. You will be redirected to complete payment.
          </div>

          {/* CTA */}
          <button
            type="submit"
            disabled={loading || (needsDetails && (!name.trim() || !phone.trim()))}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[56px]"
          >
            {loading
              ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <><ChevronRight className="w-5 h-5" /> Proceed to Payment &mdash; {fmt(totalCents)}</>}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
