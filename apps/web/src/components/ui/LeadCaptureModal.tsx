'use client';
import { useState } from 'react';
import { X, Bell, CheckCircle } from 'lucide-react';
import { useVisitorTracking } from '@/hooks/useVisitorTracking';

interface Props {
  raffleId?: string;
  raffleTitle?: string;
  slotNumbers?: number[];
  userId?: string;
  onClose: () => void;
  /** Called after successful lead capture */
  onCaptured?: () => void;
  /** If true, shows as a "notify me" widget rather than a checkout gate */
  mode?: 'notify' | 'checkout';
}

export function LeadCaptureModal({
  raffleId, raffleTitle, slotNumbers, userId,
  onClose, onCaptured, mode = 'notify',
}: Props) {
  const { captureLead } = useVisitorTracking(userId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError('Please enter your name.'); return; }
    if (!email.trim() && !phone.trim()) { setError('Please enter your email or mobile number.'); return; }
    if (!consent) { setError('Please agree to receive updates.'); return; }

    setLoading(true);
    setError('');
    const ok = await captureLead({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      raffleId,
      raffleTitle,
      slotNumbers,
      consentGiven: consent,
      source: mode === 'checkout' ? 'checkout' : 'lead_form',
    });
    setLoading(false);

    if (ok) {
      setDone(true);
      setTimeout(() => { onCaptured?.(); onClose(); }, 2000);
    } else {
      setError('Something went wrong. Please try again.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-400" />
            <p className="text-sm font-bold text-white">
              {mode === 'checkout' ? 'Save your selection' : 'Get raffle updates'}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-3 py-10 px-5">
            <CheckCircle className="w-10 h-10 text-emerald-400" />
            <p className="text-white font-bold text-center">You&apos;re on the list!</p>
            <p className="text-gray-400 text-sm text-center">We&apos;ll notify you about this raffle.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {raffleTitle && (
              <p className="text-xs text-gray-400">
                Interested in: <span className="text-white font-semibold">{raffleTitle}</span>
                {slotNumbers && slotNumbers.length > 0 && (
                  <> · Slots: <span className="text-indigo-300">{slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}</span></>
                )}
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Full name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Mobile number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09XX XXX XXXX"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-indigo-500 flex-shrink-0"
              />
              <span className="text-xs text-gray-400 leading-relaxed">
                I agree to receive raffle updates and have read the{' '}
                <a href="/privacy" target="_blank" className="text-indigo-400 hover:underline">Privacy Notice</a>.
              </span>
            </label>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-colors"
            >
              {loading ? 'Saving…' : mode === 'checkout' ? 'Save & Continue' : 'Notify Me'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
