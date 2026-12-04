'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Ticket, ExternalLink, Loader2, CheckCircle2, X } from 'lucide-react';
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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-white">My Tickets</h1>
        <p className="text-dark-300 text-sm mt-0.5">All raffle tickets on your account.</p>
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
          <Ticket className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">No tickets yet</h3>
          <p className="text-dark-300 mb-5 text-sm">Enter a raffle to see your tickets here.</p>
          <Link href="/raffles" className="btn-primary">Browse Raffles</Link>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-dark-200 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active ({active.length})
              </h2>
              <TicketCards tickets={active} />
            </div>
          )}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-dark-400 uppercase tracking-wider">Past ({completed.length})</h2>
              <TicketCards tickets={completed} />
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
              <p className="text-white font-bold text-sm leading-tight truncate">{t.raffle.title}</p>
              <p className="text-dark-300 text-xs mt-0.5 truncate">{t.raffle.prizeDescription}</p>
            </div>
            <Badge label={t.status} variant={badgeVariantForStatus(t.status)} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-dark-400 text-[10px] uppercase tracking-wider">Ticket</p>
                <p className="text-brand-400 font-black text-lg font-mono">#{t.ticketNumber}</p>
              </div>
              <div>
                <p className="text-dark-400 text-[10px] uppercase tracking-wider">Draw Date</p>
                <p className="text-white text-xs font-medium">{formatDate(t.raffle.drawDate)}</p>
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
