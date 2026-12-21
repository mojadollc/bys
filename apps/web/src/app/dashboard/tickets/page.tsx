'use client';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Ticket, ExternalLink, Loader2, CheckCircle2, X, Calendar, Trophy, Hash, Clock, Lock } from 'lucide-react';
import { authApi, type MyTicket } from '@/lib/auth/api';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

export default function MyTicketsPage() {
  const [tickets, setTickets]           = useState<MyTicket[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showBanner, setShowBanner]     = useState(false);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [showToast, setShowToast]       = useState(false);
  const [toastTickets, setToastTickets] = useState<MyTicket[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchParams = useSearchParams();
  const router       = useRouter();
  const { user }     = useAuth();

  useEffect(() => {
    if (searchParams.get('payment') !== 'success') return;
    setShowBanner(true);
    router.replace('/dashboard/tickets', { scroll: false });
    // Load tickets and show slide-in toast with purchased ticket numbers
    authApi.getMyTickets().then((data) => {
      const recent = data
        .filter((t) => t.status === 'PAID')
        .sort((a, b) => new Date(b.purchasedAt ?? b.createdAt).getTime() - new Date(a.purchasedAt ?? a.createdAt).getTime())
        .slice(0, 5);
      if (!recent.length) return;
      setToastTickets(recent);
      setTimeout(() => setShowToast(true), 600);
      toastTimer.current = setTimeout(() => setShowToast(false), 6600);
    }).catch(() => {});
    return () => { if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Force new phone-verified users (no PIN yet) to set their PIN
  useEffect(() => {
    if (user && user.isPhoneVerified) {
      authApi.checkPhone(user.phone!).then((check) => {
        if (!check.hasPin) setShowPinPrompt(true);
      }).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    authApi.getMyTickets()
      .then(setTickets)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const active    = tickets.filter((t) => t.raffle.status === 'ACTIVE');
  const completed = tickets.filter((t) => t.raffle.status !== 'ACTIVE');

  return (
    <div className="space-y-5 md:space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-white">My Tickets</h1>
        <p className="text-[#888888] text-sm mt-0.5">All raffle tickets on your account.</p>
      </div>

      {/* Slide-in toast notification after payment */}
      <div
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[350] w-[calc(100%-2rem)] max-w-sm transition-all duration-500"
        style={{ transform: `translateX(-50%) translateY(${showToast ? '0' : '-120%'})`, opacity: showToast ? 1 : 0 }}
      >
        <div className="bg-[#0f1f0f] border border-emerald-500/40 rounded-2xl p-4 shadow-2xl flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-emerald-300 font-black text-sm">Payment Confirmed! 🎉</p>
            <p className="text-emerald-400/70 text-xs mt-0.5 mb-2">Your ticket{toastTickets.length > 1 ? 's are' : ' is'} locked in. Good luck!</p>
            <div className="flex flex-wrap gap-1.5">
              {toastTickets.map((t) => (
                <span key={t.id} className="inline-flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-black px-2 py-0.5 rounded-lg">
                  <Ticket className="w-3 h-3" />#{t.ticketNumber}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => { setShowToast(false); if (toastTimer.current) clearTimeout(toastTimer.current); }}
            className="text-emerald-600/60 hover:text-emerald-400 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showBanner && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-emerald-300 font-bold text-sm">Payment successful! 🎉</p>
            <p className="text-emerald-400/80 text-xs mt-0.5">Your tickets are confirmed. Receipt sent to your email.</p>
          </div>
          <button onClick={() => setShowBanner(false)} className="text-emerald-500/60 hover:text-emerald-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {showPinPrompt && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4" onClick={(e) => e.stopPropagation()}>
          <div className="w-full max-w-sm bg-[#111] border border-white/10 rounded-3xl p-7 flex flex-col items-center text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center mb-5">
              <Lock className="w-7 h-7 text-brand-400" />
            </div>
            <h2 className="text-white font-black text-xl mb-2">Set your PIN 🔐</h2>
            <p className="text-white/60 text-sm leading-relaxed mb-6">
              You need a 4-digit PIN to sign in next time.<br />
              No OTP needed after this — just your phone number and PIN.
            </p>
            <Link
              href="/auth/set-pin"
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-brand-gradient text-white font-black text-base shadow-brand active:scale-[0.98] transition-all"
            >
              <Lock className="w-5 h-5" /> Set My PIN Now
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-10 text-center">
          <Ticket className="w-12 h-12 text-[#3d3d3d] mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No tickets yet</h3>
          <p className="text-[#888888] mb-5 text-sm">Enter a raffle to see your tickets here.</p>
          <Link href="/raffles" className="btn-primary">Browse Raffles</Link>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active ({active.length})
              </h2>
              <div className="md:hidden"><TicketCards tickets={active} /></div>
              <div className="hidden md:block"><TicketTable tickets={active} /></div>
            </div>
          )}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm md:text-base font-bold text-[#888888]">Past ({completed.length})</h2>
              <div className="md:hidden"><TicketCards tickets={completed} /></div>
              <div className="hidden md:block"><TicketTable tickets={completed} /></div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TicketCards({ tickets }: { tickets: MyTicket[] }) {
  return (
    <div className="space-y-3">
      {tickets.map((t) => (
        <div key={t.id} className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">{t.raffle.title}</p>
              <p className="text-[#888888] text-xs mt-0.5 truncate">{t.raffle.prizeDescription}</p>
            </div>
            <Badge label={t.status} variant={badgeVariantForStatus(t.status)} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#111111] rounded-xl p-2.5">
              <p className="text-[#555555] text-[10px] uppercase tracking-wider flex items-center gap-1"><Hash className="w-3 h-3" />Ticket</p>
              <p className="text-brand-400 font-black text-lg font-mono mt-0.5">#{t.ticketNumber}</p>
            </div>
            <div className="bg-[#111111] rounded-xl p-2.5">
              <p className="text-[#555555] text-[10px] uppercase tracking-wider flex items-center gap-1"><Calendar className="w-3 h-3" />Draw</p>
              <p className="text-white text-xs font-semibold mt-0.5">{formatDate(t.raffle.drawDate)}</p>
            </div>
            <div className="bg-[#111111] rounded-xl p-2.5">
              <p className="text-[#555555] text-[10px] uppercase tracking-wider flex items-center gap-1"><Trophy className="w-3 h-3" />Raffle</p>
              <p className="text-white text-xs font-semibold mt-0.5 truncate">
                {t.raffle.status === 'ACTIVE'
                  ? <span className="text-emerald-400">Live</span>
                  : t.raffle.status === 'COMPLETED'
                  ? <span className="text-blue-400">Done</span>
                  : t.raffle.status}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-[#2d2d2d]">
            <div className="flex items-center gap-1 text-[#555555] text-xs">
              <Clock className="w-3 h-3" />
              Purchased {t.purchasedAt ? formatDate(t.purchasedAt) : '—'}
            </div>
            <Link href={`/raffles/${t.raffle.id}`} className="flex items-center gap-1 text-brand-400 text-xs font-semibold">
              View Raffle <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

function TicketTable({ tickets }: { tickets: MyTicket[] }) {
  return (
    <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#2d2d2d] text-[#888888] text-xs uppercase tracking-wider">
              <th className="text-left px-5 py-3">Raffle</th>
              <th className="text-left px-5 py-3">Ticket #</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">Raffle Status</th>
              <th className="text-left px-5 py-3">Draw Date</th>
              <th className="text-left px-5 py-3">Purchased</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id} className="border-b border-[#2d2d2d] last:border-0 hover:bg-white/5 transition-colors">
                <td className="px-5 py-4">
                  <p className="text-white font-medium">{t.raffle.title}</p>
                  <p className="text-[#888888] text-xs">{t.raffle.prizeDescription}</p>
                </td>
                <td className="px-5 py-4 font-mono text-brand-400 font-bold text-base">#{t.ticketNumber}</td>
                <td className="px-5 py-4"><Badge label={t.status} variant={badgeVariantForStatus(t.status)} /></td>
                <td className="px-5 py-4">
                  <span className={`text-xs font-semibold ${
                    t.raffle.status === 'ACTIVE' ? 'text-emerald-400' :
                    t.raffle.status === 'COMPLETED' ? 'text-blue-400' : 'text-[#888888]'
                  }`}>{t.raffle.status}</span>
                </td>
                <td className="px-5 py-4">
                  <span className="flex items-center gap-1.5 text-[#cccccc]">
                    <Calendar className="w-3.5 h-3.5 text-brand-400" />
                    {formatDate(t.raffle.drawDate)}
                  </span>
                </td>
                <td className="px-5 py-4 text-[#cccccc]">{t.purchasedAt ? formatDate(t.purchasedAt) : '—'}</td>
                <td className="px-5 py-4">
                  <Link href={`/raffles/${t.raffle.id}`} className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs">
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
