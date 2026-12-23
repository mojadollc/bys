'use client';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ShoppingCart, User, Phone, ChevronRight, Ticket, Lock, Clock, ArrowLeft } from 'lucide-react';
import { RecaptchaVerifier, signInWithPhoneNumber, type AuthError } from 'firebase/auth';
import { auth } from '@/lib/firebase';

function firebaseMsg(err: unknown): string {
  const code = (err as AuthError)?.code ?? '';
  switch (code) {
    case 'auth/invalid-phone-number':       return 'Invalid phone number. Use format 09171234567.';
    case 'auth/missing-phone-number':       return 'Please enter your mobile number.';
    case 'auth/too-many-requests':          return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/quota-exceeded':             return 'SMS quota exceeded. Please try again later.';
    case 'auth/captcha-check-failed':       return 'Security check failed. Please refresh and try again.';
    case 'auth/invalid-verification-code':  return 'Incorrect OTP code. Please check and try again.';
    case 'auth/code-expired':               return 'OTP expired. Go back and request a new one.';
    case 'auth/missing-verification-code':  return 'Please enter the OTP code.';
    case 'auth/session-expired':            return 'Session expired. Go back and request a new OTP.';
    case 'auth/invalid-verification-id':    return 'Verification session invalid. Go back and retry.';
    case 'auth/network-request-failed':     return 'Network error. Check your connection and try again.';
    case 'auth/user-disabled':              return 'This account has been disabled. Contact support.';
    case 'auth/operation-not-allowed':      return 'Phone sign-in is not enabled. Contact support.';
    case 'auth/app-not-authorized':         return 'App not authorized for phone sign-in. Contact support.';
    case 'auth/phone-number-already-exists': return 'This number is already registered. Please sign in.';
    default:
      if (code) return `Verification failed (${code.replace('auth/', '')}). Please try again.`;
      return (err instanceof Error ? err.message : null) || 'Something went wrong. Please try again.';
  }
}

interface Props {
  slots: number[];
  totalCents: number;
  defaultName: string;
  defaultEmail: string;
  defaultPhone?: string;
  raffleTitle?: string;
  isGuest?: boolean;
  secondsLeft?: number;
  /** For guests: called with (name, phone, idToken) after OTP verified. For logged-in: called with (name, email, phone). */
  onConfirm: (name: string, email: string, phone: string, idToken?: string) => void;
  onClose: () => void;
  loading: boolean;
}

function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

function formatSeconds(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (d.startsWith('63') && d.length === 12) return `+${d}`;
  if (d.startsWith('0') && d.length === 11) return `+63${d.slice(1)}`;
  if (d.length === 10) return `+63${d}`;
  return raw.startsWith('+') ? raw : `+${d}`;
}

type Step = 'details' | 'otp';

export function CheckoutConfirmModal({
  slots, totalCents, defaultName, defaultEmail, defaultPhone = '',
  raffleTitle, isGuest, secondsLeft, onConfirm, onClose, loading,
}: Props) {
  const [name,  setName]  = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [step,  setStep]  = useState<Step>('details');
  const [otp,   setOtp]   = useState('');
  const [otpError, setOtpError] = useState('');
  const [sending,  setSending]  = useState(false);
  const [mounted,  setMounted]  = useState(false);
  const confirmationRef  = useRef<Awaited<ReturnType<typeof signInWithPhoneNumber>> | null>(null);
  const recaptchaVerRef  = useRef<RecaptchaVerifier | null>(null);
  const recaptchaElRef   = useRef<HTMLDivElement | null>(null);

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

    return () => {
      document.body.style.overflow = '';
      try { recaptchaVerRef.current?.clear(); } catch { /* ignore */ }
      try { recaptchaElRef.current?.remove(); } catch { /* ignore */ }
      recaptchaVerRef.current = null;
      recaptchaElRef.current = null;
    };
  }, []);

  const inp = 'w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all';
  const needsDetails = isGuest;

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setOtpError('');
    setSending(true);
    try {
      // Always create a fresh element + verifier to avoid "already rendered" error
      if (!recaptchaVerRef.current) {
        const el = document.createElement('div');
        document.body.appendChild(el);
        recaptchaElRef.current = el;
        recaptchaVerRef.current = new RecaptchaVerifier(auth, el, { size: 'invisible' });
      }
      const e164 = normalizePhone(phone);
      confirmationRef.current = await signInWithPhoneNumber(auth, e164, recaptchaVerRef.current);
      setStep('otp');
    } catch (err: unknown) {
      // Clear the verifier on failure so a fresh element+verifier is created on retry
      try { recaptchaVerRef.current?.clear(); } catch { /* ignore */ }
      try { recaptchaElRef.current?.remove(); } catch { /* ignore */ }
      recaptchaVerRef.current = null;
      recaptchaElRef.current = null;
      setOtpError(firebaseMsg(err));
    } finally {
      setSending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setOtpError('');
    setSending(true);
    try {
      const cred = await confirmationRef.current!.confirm(otp);
      const idToken = await cred.user.getIdToken();
      // Pass idToken so the parent can call verifyPhoneOtp → marks phone as verified
      onConfirm(name.trim(), defaultEmail, normalizePhone(phone), idToken);
    } catch (err: unknown) {
      setOtpError(firebaseMsg(err));
    } finally {
      setSending(false);
    }
  }

  function handleLoggedInSubmit(e: React.FormEvent) {
    e.preventDefault();
    onConfirm(defaultName, defaultEmail, defaultPhone ?? '');
  }

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex flex-col justify-end sm:justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col"
        style={{ maxHeight: 'min(92dvh, calc(100dvh - 80px))' }}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            {needsDetails && step === 'otp' && (
              <button onClick={() => { setStep('details'); setOtp(''); setOtpError(''); }} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-slate-900 font-bold text-sm">
                {needsDetails && step === 'otp' ? 'Verify Phone' : 'Confirm & Pay'}
              </p>
              {raffleTitle && <p className="text-slate-400 text-xs truncate max-w-[200px]">{raffleTitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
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
                <Clock className={`w-3.5 h-3.5 ${isExpiring ? 'animate-pulse text-red-500' : localSeconds > 60 ? 'text-emerald-500' : 'text-amber-500'}`} />
                <span className={`text-xs font-black tabular-nums ${isExpiring ? 'text-red-500' : localSeconds > 60 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {formatSeconds(localSeconds)}
                </span>
              </div>
            )}
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isExpiring && (
          <div className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border-b border-red-100">
            <Clock className="w-3.5 h-3.5 text-red-500 animate-pulse flex-shrink-0" />
            <p className="text-red-600 text-xs font-semibold">
              ⚠️ Your slots expire in {formatSeconds(localSeconds)} — complete payment now!
            </p>
          </div>
        )}

        {/* Body */}
        <div className="px-5 pb-8 pt-5 space-y-5 overflow-y-auto flex-1 overscroll-contain">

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

          {/* Guest — Step 1: name + phone */}
          {needsDetails && step === 'details' && (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div>
                <p className="text-slate-700 text-sm font-semibold">Your details</p>
                <p className="text-slate-400 text-xs mt-0.5">We'll verify your mobile number to secure your tickets.</p>
              </div>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input required type="text" placeholder="Full name" value={name}
                  onChange={(e) => setName(e.target.value)} className={`${inp} pl-10`} autoFocus />
              </div>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input required type="tel" inputMode="numeric" maxLength={11} pattern="09[0-9]{9}" placeholder="09000000000" value={phone}
                  onChange={(e) => setPhone(e.target.value)} className={`${inp} pl-10`} />
              </div>
              {otpError && <p className="text-red-500 text-xs">{otpError}</p>}
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                Your number is verified once — future logins use PIN only.
              </div>
              <button
                type="submit"
                disabled={sending || !name.trim() || !phone.trim()}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[56px]"
              >
                {sending
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><Phone className="w-5 h-5" /> Send OTP</>}
              </button>
            </form>
          )}

          {/* Guest — Step 2: OTP */}
          {needsDetails && step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <div>
                <p className="text-slate-700 text-sm font-semibold">Enter OTP</p>
                <p className="text-slate-400 text-xs mt-0.5">
                  Code sent to <span className="font-semibold text-slate-600">{phone}</span>
                </p>
              </div>
              <input
                required type="text" inputMode="numeric" maxLength={6}
                placeholder="6-digit code" value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className={`${inp} tracking-widest text-center text-xl`}
                autoFocus
              />
              {otpError && <p className="text-red-500 text-xs">{otpError}</p>}
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                After verification you'll set a PIN — no OTP needed for future logins.
              </div>
              <button
                type="submit"
                disabled={sending || loading || otp.length < 6}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[56px]"
              >
                {sending || loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><ChevronRight className="w-5 h-5" /> Verify &amp; Pay — {fmt(totalCents)}</>}
              </button>
            </form>
          )}

          {/* Logged-in user — no OTP needed */}
          {!needsDetails && (
            <form onSubmit={handleLoggedInSubmit} className="space-y-5">
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                Secured by HitPay. You will be redirected to complete payment.
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-50 touch-manipulation min-h-[56px]"
              >
                {loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><ChevronRight className="w-5 h-5" /> Proceed to Payment &mdash; {fmt(totalCents)}</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
