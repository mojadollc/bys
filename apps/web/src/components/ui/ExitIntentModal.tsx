'use client';
import { useEffect, useRef, useState } from 'react';
import { X, Car, Bell, CheckCircle, Flame } from 'lucide-react';
import { useVisitorTracking } from '@/hooks/useVisitorTracking';

interface Props {
  raffleId: string;
  raffleTitle: string;
  ticketPrice: number;
  raffleImage?: string;
  userId?: string;
  /** Slots the visitor had selected — passed in so they're recorded with the lead */
  selectedSlots?: number[];
}

const SESSION_KEY = 'bys_exit_shown';

export function ExitIntentModal({
  raffleId, raffleTitle, ticketPrice, raffleImage, userId, selectedSlots = [],
}: Props) {
  const [visible, setVisible]   = useState(false);
  const [name, setName]         = useState('');
  const [phone, setPhone]       = useState('');
  const [email, setEmail]       = useState('');
  const [consent, setConsent]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);
  const [error, setError]       = useState('');
  const firedRef                = useRef(false);

  const { track, captureLead } = useVisitorTracking(userId);

  // ── Trigger logic ────────────────────────────────────────────────────────────
  useEffect(() => {
    // Only show once per browser session
    if (sessionStorage.getItem(SESSION_KEY)) return;

    function fire() {
      if (firedRef.current) return;
      firedRef.current = true;
      sessionStorage.setItem(SESSION_KEY, '1');
      setVisible(true);
      // Record as exit-intent event
      track('CHECKOUT_ABANDONED', {
        raffleId,
        raffleTitle,
        slotNumbers: selectedSlots,
        metadata: { trigger: 'exit_intent' },
      });
    }

    // Desktop: mouse leaves through the top of the viewport
    function onMouseOut(e: MouseEvent) {
      if (e.clientY <= 0 && !e.relatedTarget) fire();
    }

    // Mobile / tab switch: page becomes hidden
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') fire();
    }

    document.addEventListener('mouseout', onMouseOut);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raffleId]);

  // ── Submit ───────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError('Please enter your name.'); return; }
    if (!phone.trim() && !email.trim()) { setError('Please enter your mobile number or email.'); return; }
    if (!consent) { setError('Please agree to receive updates.'); return; }

    setLoading(true);
    setError('');

    const ok = await captureLead({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      raffleId,
      raffleTitle,
      slotNumbers: selectedSlots,
      consentGiven: consent,
      source: 'exit_intent',
    });

    setLoading(false);
    if (ok) {
      setDone(true);
    } else {
      setError('Something went wrong. Please try again.');
    }
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className="relative w-full max-w-md rounded-3xl overflow-hidden shadow-2xl"
        style={{ background: 'linear-gradient(160deg,#0f0f1a 0%,#1a1025 100%)', border: '1px solid rgba(255,255,255,0.1)' }}
      >
        {/* Close */}
        <button
          onClick={() => setVisible(false)}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Hero strip */}
        <div className="relative px-6 pt-8 pb-5 text-center"
          style={{ background: 'linear-gradient(135deg,rgba(249,115,22,0.15),rgba(139,92,246,0.15))' }}>
          <div className="flex items-center justify-center gap-2 mb-3">
            <Flame className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-orange-400 uppercase tracking-widest">Wait before you go!</span>
            <Flame className="w-4 h-4 text-orange-400" />
          </div>

          {raffleImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={raffleImage}
              alt={raffleTitle}
              className="w-24 h-16 object-cover rounded-xl mx-auto mb-3 ring-2 ring-orange-500/40"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-orange-500/20 flex items-center justify-center mx-auto mb-3">
              <Car className="w-8 h-8 text-orange-400" />
            </div>
          )}

          <h2 className="text-white font-black text-xl leading-tight mb-1">
            Your dream car<br />could be yours!
          </h2>
          <p className="text-orange-300 font-bold text-sm">
            Only ₱{Number(ticketPrice).toLocaleString('en-PH')} per ticket
          </p>
          {selectedSlots.length > 0 && (
            <p className="text-white/50 text-xs mt-1">
              Your selected slots: {selectedSlots.map((n) => String(n).padStart(3, '0')).join(', ')}
            </p>
          )}
        </div>

        {/* Form */}
        <div className="px-6 pb-6 pt-4">
          {done ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle className="w-12 h-12 text-emerald-400" />
              <p className="text-white font-black text-lg text-center">You&apos;re on the list! 🎉</p>
              <p className="text-gray-400 text-sm text-center">
                We&apos;ll notify you when your favorite slots are available.
              </p>
              <button
                onClick={() => setVisible(false)}
                className="mt-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <Bell className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <p className="text-sm font-semibold text-white">
                  Want to know when your favorite ticket numbers become available?
                </p>
              </div>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-indigo-500 transition-colors"
              />

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile number — 09XX XXX XXXX"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-indigo-500 transition-colors"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-indigo-500 transition-colors"
              />

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-indigo-500 flex-shrink-0"
                />
                <span className="text-xs text-white/40 leading-relaxed">
                  I agree to receive raffle updates and have read the{' '}
                  <a href="/privacy" target="_blank" className="text-indigo-400 hover:underline">Privacy Notice</a>.
                </span>
              </label>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-black text-sm text-white disabled:opacity-50 transition-all active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)' }}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving…
                  </span>
                ) : (
                  '🔔 Notify Me'
                )}
              </button>

              <button
                type="button"
                onClick={() => setVisible(false)}
                className="w-full text-xs text-white/30 hover:text-white/50 transition-colors py-1"
              >
                No thanks, I&apos;ll pass on my dream car
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
