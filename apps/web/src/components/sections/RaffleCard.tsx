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
    <Link href={`/raffles/${raffle.id}`} className="card flex flex-col group">
      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden bg-dark-700">
        <Image src={image} alt={raffle.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 100vw, 50vw" unoptimized />
        <div className="absolute inset-0 bg-card-gradient" />
        <div className="absolute top-3 left-3">
          <Badge
            label={raffle.status}
            variant={raffle.status === 'ACTIVE' ? 'green' : raffle.status === 'COMPLETED' ? 'gray' : 'orange'}
          />
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-slate-900 font-bold text-lg mb-1">{raffle.title}</h3>
        <p className="text-slate-600 text-sm mb-4 flex-1">{raffle.description}</p>

        <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} className="mb-4" />

        {raffle.status === 'ACTIVE' && (
          <div className="mb-4">
            <p className="text-slate-500 text-xs mb-2">Draw closes</p>
            <Countdown target={raffle.drawDate} />
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <div>
            <p className="text-2xs text-slate-500">Ticket price</p>
            <p className="text-slate-900 font-bold text-lg">{formatPrice(raffle.ticketPrice)}</p>
          </div>
          <span className={raffle.status === 'ACTIVE' ? 'btn-primary text-sm py-2 px-5' : 'btn-secondary text-sm py-2 px-5'}>
            {raffle.status === 'ACTIVE' ? 'Enter Now' : 'View Details'}
          </span>
        </div>
      </div>
    </Link>
  );
}
