import Link from 'next/link';
import Image from 'next/image';
import type { Raffle } from '@bys/types';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Countdown } from '@/components/ui/Countdown';
import { formatPrice } from '@/lib/utils';

export function RaffleCard({ raffle }: { raffle: Raffle }) {
  const image = raffle.imageUrl || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';

  return (
    <Link
      href={`/raffles/${raffle.id}`}
      className="group relative flex flex-col rounded-2xl overflow-hidden border border-slate-700/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)] hover:shadow-[0_8px_40px_-8px_rgba(249,115,22,0.35)] hover:border-brand-500/50 transition-all duration-300"
      style={{ background: 'linear-gradient(160deg, #0f172a 0%, #1e1b4b 40%, #1e293b 70%, #1c1108 100%)' }}
    >
      {/* Subtle top shimmer line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" />

      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden">
        <Image
          src={image} alt={raffle.title} fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 768px) 100vw, 50vw" unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-[#0f172a]/30 to-transparent" />
        <div className="absolute top-3 left-3">
          <Badge
            label={raffle.status}
            variant={raffle.status === 'ACTIVE' ? 'green' : raffle.status === 'COMPLETED' ? 'gray' : 'orange'}
          />
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-white font-bold text-lg mb-1">{raffle.title}</h3>
        <p className="text-slate-400 text-sm mb-4 flex-1">{raffle.description}</p>

        <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} className="mb-4" />

        {raffle.status === 'ACTIVE' && (
          <div className="mb-4">
            <p className="text-slate-400 text-xs mb-2">Draw closes</p>
            <Countdown target={raffle.drawDate} />
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div>
            <p className="text-2xs text-slate-400">Ticket price</p>
            <p className="text-white font-bold text-lg">{formatPrice(raffle.ticketPrice)}</p>
          </div>
          <span className={raffle.status === 'ACTIVE' ? 'btn-primary text-sm py-2 px-5' : 'btn-secondary text-sm py-2 px-5'}>
            {raffle.status === 'ACTIVE' ? 'Enter Now' : 'View Details'}
          </span>
        </div>
      </div>

      {/* Bottom glow accent */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />
    </Link>
  );
}
