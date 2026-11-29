import Link from 'next/link';
import Image from 'next/image';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import type { ApiVehicle } from '@/lib/types/api';

export function VehicleCard({ vehicle }: { vehicle: ApiVehicle }) {
  const image = vehicle.imageUrls?.[0];
  const price = (vehicle.priceCents / 100).toLocaleString('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });

  return (
    <Link href={`/vehicles/${vehicle.id}`} className="card group block">
      <div className="relative aspect-[16/10] overflow-hidden bg-dark-700">
        {image ? (
          <Image
            src={image}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-dark-400 text-sm">No image</div>
        )}
        <div className="absolute inset-0 bg-card-gradient" />
        <div className="absolute top-3 right-3">
          <Badge label={vehicle.condition} variant={badgeVariantForStatus(vehicle.condition)} />
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3">
          <p className="text-dark-200 text-xs font-medium uppercase tracking-wider mb-1">{vehicle.year}</p>
          <h3 className="text-white font-bold text-lg leading-tight group-hover:text-brand-400 transition-colors">
            {vehicle.make} {vehicle.model}
          </h3>
          <p className="text-dark-100 text-sm">{vehicle.trim}</p>
        </div>

        {vehicle.description && (
          <p className="text-dark-200 text-xs leading-relaxed mb-4 line-clamp-2">{vehicle.description}</p>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-dark-500">
          <div>
            <p className="text-2xs text-dark-200 uppercase tracking-wide">Prize Value</p>
            <p className="text-white font-bold text-xl">{price}</p>
          </div>
          {vehicle.raffleId && (
            <span className="badge-orange text-xs">Enter Raffle</span>
          )}
        </div>
      </div>
    </Link>
  );
}
