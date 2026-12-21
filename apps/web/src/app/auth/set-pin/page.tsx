'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { authApi } from '@/lib/auth/api';

export default function SetPinPage() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Block browser back button — push a duplicate history entry so back just stays here
  useEffect(() => {
    window.history.pushState(null, '', window.location.href);
    const block = () => window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', block);
    return () => window.removeEventListener('popstate', block);
  }, []);

  const inp = 'w-full bg-white border border-slate-200 rounded-2xl px-4 py-4 text-slate-900 text-base placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all tracking-widest text-center text-2xl';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin)) { setError('PIN must be exactly 4 digits'); return; }
    if (pin !== confirm) { setError('PINs do not match'); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.setPin(pin);
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to set PIN');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:items-center md:justify-center">
      <div className="w-full md:max-w-md bg-white md:border md:border-slate-200 md:rounded-3xl md:shadow-sm flex flex-col">
        <div className="flex items-center px-5 pt-10 pb-6 md:pt-8 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 flex-shrink-0">
              <Image src="/icons/logo-icon.png" alt="MyLuckyWheels" fill className="object-contain" />
            </div>
            <span className="text-lg font-black text-slate-900">MyLucky<span className="text-brand-500">Wheels</span></span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col px-5 pb-8 pt-6">
          <div className="mb-7">
            <h1 className="text-3xl font-black text-slate-900 mb-1.5">Set your PIN 🔐</h1>
            <p className="text-slate-500 text-base">Choose a 4-digit PIN to sign in quickly next time.</p>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">4-digit PIN</label>
              <input type="password" inputMode="numeric" maxLength={4} required value={pin}
                onChange={(e) => setPin(e.target.value)} placeholder="••••" className={inp} />
            </div>
            <div>
              <label className="block text-slate-700 text-sm font-semibold mb-2">Confirm PIN</label>
              <input type="password" inputMode="numeric" maxLength={4} required value={confirm}
                onChange={(e) => setConfirm(e.target.value)} placeholder="••••" className={inp} />
            </div>
            <div className="pt-2">
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all disabled:opacity-60 min-h-[56px]">
                {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Save PIN <ArrowRight className="w-5 h-5" /></>}
              </button>
            </div>
          </form>


        </div>
      </div>
    </div>
  );
}
