'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Ticket, ExternalLink, Loader2, CheckCircle2, X, Calendar, Trophy, Hash, Clock } from 'lucide-react';
import { authApi, type MyTicket } from '@/lib/auth/api';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

export default function MyTicketsPage() {
  const [tickets, setTickets]       = useState<MyTicket[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showBanner, setShowBanner] = useState(false);
  const searchParams = useSearchParams();
  const router       = useRouter();

  useEffect(() => {
    if (searchParams.get('payment') === 'success') {
      setShowBanner(true);
      router.replace('/dashboard/tickets', { scroll: false });
    }
  }, [searchParams, router]);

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
        <p className="text-dark-300 text-sm mt-0.5">All raffle tickets on your account.</p>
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

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="card p-10 text-center">
          <Ticket className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No tickets yet</h3>
          <p className="text-dark-300 mb-5 text-sm">Enter a raffle to see your tickets here.</p>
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
              <h2 className="text-sm md:text-base font-bold text-dark-300">Past ({completed.length})</h2>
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
        <div key={t.id} className="card p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">{t.raffle.title}</p>
              <p className="text-dark-300 text-xs mt-0.5 truncate">{t.raffle.prizeDescription}</p>
            </div>
            <Badge label={t.status} variant={badgeVariantForStatus(t.status)} />
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-dark-700 rounded-xl p-2.5">
              <p className="text-dark-400 text-[10px] uppercase tracking-wider flex items-center gap-1"><Hash className="w-3 h-3" />Ticket</p>
              <p className="text-brand-400 font-black text-lg font-mono mt-0.5">#{t.ticketNumber}</p>
            </div>
            <div className="bg-dark-700 rounded-xl p-2.5">
              <p className="text-dark-400 text-[10px] uppercase tracking-wider flex items-center gap-1"><Calendar className="w-3 h-3" />Draw</p>
              <p className="text-white text-xs font-semibold mt-0.5">{formatDate(t.raffle.drawDate)}</p>
            </div>
            <div className="bg-dark-700 rounded-xl p-2.5">
              <p className="text-dark-400 text-[10px] uppercase tracking-wider flex items-center gap-1"><Trophy className="w-3 h-3" />Raffle</p>
              <p className="text-white text-xs font-semibold mt-0.5 truncate">
                {t.raffle.status === 'ACTIVE'
                  ? <span className="text-emerald-400">Live</span>
                  : t.raffle.status === 'COMPLETED'
                  ? <span className="text-blue-400">Done</span>
                  : t.raffle.status}
              </p>
            </div>
          </div>

          {/* Purchased + link */}
          <div className="flex items-center justify-between pt-1 border-t border-dark-600">
            <div className="flex items-center gap-1 text-dark-400 text-xs">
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
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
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
              <tr key={t.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50 transition-colors">
                <td className="px-5 py-4">
                  <p className="text-white font-medium">{t.raffle.title}</p>
                  <p className="text-dark-300 text-xs">{t.raffle.prizeDescription}</p>
                </td>
                <td className="px-5 py-4 font-mono text-brand-400 font-bold text-base">#{t.ticketNumber}</td>
                <td className="px-5 py-4"><Badge label={t.status} variant={badgeVariantForStatus(t.status)} /></td>
                <td className="px-5 py-4">
                  <span className={`text-xs font-semibold ${
                    t.raffle.status === 'ACTIVE' ? 'text-emerald-400' :
                    t.raffle.status === 'COMPLETED' ? 'text-blue-400' : 'text-dark-300'
                  }`}>{t.raffle.status}</span>
                </td>
                <td className="px-5 py-4">
                  <span className="flex items-center gap-1.5 text-dark-100">
                    <Calendar className="w-3.5 h-3.5 text-brand-400" />
                    {formatDate(t.raffle.drawDate)}
                  </span>
                </td>
                <td className="px-5 py-4 text-dark-100">{t.purchasedAt ? formatDate(t.purchasedAt) : '—'}</td>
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

export default function MyTicketsPage() {
  const [tickets, setTickets]       = useState<MyTicket[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showBanner, setShowBanner] = useState(false);
  const searchParams = useSearchParams();
  const router       = useRouter();

  useEffect(() => {
    if (searchParams.get('payment') === 'success') {
      setShowBanner(true);
      // Clean the query param from the URL without a page reload
      router.replace('/dashboard/tickets', { scroll: false });
    }
  }, [searchParams, router]);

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
        <h1 className="text-2xl md:text-3xl font-black text-slate-900">My Tickets</h1>
        <p className="text-slate-500 text-sm mt-0.5">All raffle tickets on your account.</p>
      </div>

      {/* Payment success banner */}
      {showBanner && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-emerald-300 font-bold text-sm">Payment successful! 🎉</p>
            <p className="text-emerald-400/80 text-xs mt-0.5">Your tickets are confirmed. Receipt sent to your email.</p>
          </div>
          <button onClick={() => setShowBanner(false)} className="text-emerald-500/60">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="card p-10 text-center">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-slate-900 font-bold text-lg mb-2">No tickets yet</h3>
          <p className="text-slate-500 mb-5 text-sm">Enter a raffle to see your tickets here.</p>
          <Link href="/raffles" className="btn-primary">Browse Raffles</Link>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm md:text-lg font-bold text-slate-900 md:mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active ({active.length})
              </h2>
              {/* Mobile: cards */}
              <div className="md:hidden"><TicketCards tickets={active} /></div>
              {/* Desktop: table */}
              <div className="hidden md:block"><TicketTable tickets={active} /></div>
            </div>
          )}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm md:text-lg font-bold text-slate-500 md:mb-4">Past ({completed.length})</h2>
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
        <div key={t.id} className="card p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <p className="text-slate-900 font-bold text-sm leading-tight truncate">{t.raffle.title}</p>
              <p className="text-slate-500 text-xs mt-0.5 truncate">{t.raffle.prizeDescription}</p>
            </div>
            <Badge label={t.status} variant={badgeVariantForStatus(t.status)} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-slate-400 text-[10px] uppercase tracking-wider">Ticket</p>
                <p className="text-brand-500 font-black text-lg font-mono">#{t.ticketNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 text-[10px] uppercase tracking-wider">Draw Date</p>
                <p className="text-slate-900 text-xs font-medium">{formatDate(t.raffle.drawDate)}</p>
              </div>
            </div>
            <Link href={`/raffles/${t.raffle.id}`} className="flex items-center gap-1 text-brand-400 text-xs font-semibold">
              View <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

function TicketTable({ tickets }: { tickets: MyTicket[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
              <th className="text-left px-5 py-3">Raffle</th>
              <th className="text-left px-5 py-3">Ticket #</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">Draw Date</th>
              <th className="text-left px-5 py-3">Purchased</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                <td className="px-5 py-4">
                  <p className="text-slate-900 font-medium">{t.raffle.title}</p>
                  <p className="text-slate-500 text-xs">{t.raffle.prizeDescription}</p>
                </td>
                <td className="px-5 py-4 font-mono text-brand-600 font-bold">#{t.ticketNumber}</td>
                <td className="px-5 py-4"><Badge label={t.status} variant={badgeVariantForStatus(t.status)} /></td>
                <td className="px-5 py-4 text-slate-700">{formatDate(t.raffle.drawDate)}</td>
                <td className="px-5 py-4 text-slate-700">{t.purchasedAt ? formatDate(t.purchasedAt) : '—'}</td>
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
