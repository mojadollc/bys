import Link from 'next/link';
import Image from 'next/image';
import type { Raffle } from '@bys/types';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Countdown } from '@/components/ui/Countdown';
import { formatPrice, formatDate } from '@/lib/utils';
import { VEHICLES } from '@/lib/data/vehicles';

export function RaffleCard({ raffle }: { raffle: Raffle }) {
  const vehicle = VEHICLES.find((v) => v.raffleId === raffle.id);
  const image = vehicle?.images[0] ?? 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';

  return (
    <div className="card flex flex-col">
      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden bg-dark-700">
        <Image src={image} alt={raffle.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" unoptimized />
        <div className="absolute inset-0 bg-card-gradient" />
        <div className="absolute top-3 left-3">
          <Badge
            label={raffle.status}
            variant={raffle.status === 'ACTIVE' ? 'green' : raffle.status === 'COMPLETED' ? 'gray' : 'orange'}
          />
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-white font-bold text-lg mb-1">{raffle.title}</h3>
        <p className="text-dark-100 text-sm mb-4 flex-1">{raffle.description}</p>

        <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} className="mb-4" />

        {raffle.status === 'ACTIVE' && (
          <div className="mb-4">
            <p className="text-dark-200 text-xs mb-2">Draw closes</p>
            <Countdown target={raffle.drawDate} />
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-dark-500">
          <div>
            <p className="text-2xs text-dark-200">Ticket price</p>
            <p className="text-white font-bold text-lg">{formatPrice(raffle.ticketPrice)}</p>
          </div>
          {raffle.status === 'ACTIVE' ? (
            <Link href={`/raffles/${raffle.id}`} className="btn-primary text-sm py-2 px-5">
              Enter Now
            </Link>
          ) : (
            <Link href={`/raffles/${raffle.id}`} className="btn-secondary text-sm py-2 px-5">
              View Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
