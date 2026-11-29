import Link from 'next/link';
import Image from 'next/image';
import { Fuel, Gauge, Settings, Users } from 'lucide-react';
import type { Vehicle } from '@bys/types';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { formatPrice, formatMileage } from '@/lib/utils';

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return (
    <Link href={`/vehicles/${vehicle.id}`} className="card group block">
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-dark-700">
        <Image
          src={vehicle.images[0]}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          unoptimized
        />
        <div className="absolute inset-0 bg-card-gradient" />
        {vehicle.badge && (
          <div className="absolute top-3 left-3">
            <Badge label={vehicle.badge} variant={badgeVariantForStatus(vehicle.badge)} />
          </div>
        )}
        <div className="absolute top-3 right-3">
          <Badge label={vehicle.condition} variant={badgeVariantForStatus(vehicle.condition)} />
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="mb-3">
          <p className="text-dark-200 text-xs font-medium uppercase tracking-wider mb-1">{vehicle.year} · {vehicle.category}</p>
          <h3 className="text-white font-bold text-lg leading-tight group-hover:text-brand-400 transition-colors">
            {vehicle.make} {vehicle.model}
          </h3>
          <p className="text-dark-100 text-sm">{vehicle.trim}</p>
        </div>

        {/* Specs row */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {[
            { icon: Fuel,     label: vehicle.fuelType },
            { icon: Settings, label: vehicle.transmission },
            { icon: Gauge,    label: formatMileage(vehicle.mileage) },
            { icon: Users,    label: `${vehicle.seats} seats` },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-1.5 text-dark-100 text-xs">
              <Icon className="w-3.5 h-3.5 text-dark-300 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </div>
          ))}
        </div>

        {/* Price */}
        <div className="flex items-center justify-between pt-4 border-t border-dark-500">
          <div>
            <p className="text-2xs text-dark-200 uppercase tracking-wide">Prize Value</p>
            <p className="text-white font-bold text-xl">{formatPrice(vehicle.price)}</p>
          </div>
          {vehicle.raffleId && (
            <span className="badge-orange text-xs">Enter Raffle</span>
          )}
        </div>
      </div>
    </Link>
  );
}
