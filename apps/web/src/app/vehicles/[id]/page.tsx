import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { Section } from '@/components/ui/Section';
import { api } from '@/lib/api';
import type { ApiVehicle } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  try {
    const v = await api.get<ApiVehicle>(`/vehicles/${params.id}`);
    return { title: `${v.year} ${v.make} ${v.model}` };
  } catch {
    return { title: 'Vehicle Not Found' };
  }
}

export default async function VehicleDetailPage({ params }: { params: { id: string } }) {
  let vehicle: ApiVehicle;
  try {
    vehicle = await api.get<ApiVehicle>(`/vehicles/${params.id}`);
  } catch {
    notFound();
  }

  const price = (vehicle.priceCents / 100).toLocaleString('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
  const image = vehicle.imageUrls?.[0];

  return (
    <>
      <div className="pt-[var(--nav-height)] bg-dark-900">
        <div className="container-bys py-6">
          <Link href="/vehicles" className="inline-flex items-center gap-2 text-dark-100 hover:text-white text-sm transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Vehicles
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-dark-700">
              {image ? (
                <Image
                  src={image}
                  alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                  fill
                  className="object-cover"
                  priority
                  unoptimized
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-dark-400">No image</div>
              )}
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <Badge label={vehicle.condition} variant={badgeVariantForStatus(vehicle.condition)} />
              </div>
              <h1 className="text-4xl font-black text-white mb-1">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h1>
              <p className="text-dark-100 text-lg mb-4">{vehicle.trim}</p>
              <p className="text-dark-100 leading-relaxed mb-6">{vehicle.description}</p>

              <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5 mb-6">
                <p className="text-dark-200 text-sm mb-1">Prize Value</p>
                <p className="text-4xl font-black text-white">{price}</p>
              </div>

              {vehicle.raffleId ? (
                <Link href={`/raffles/${vehicle.raffleId}`} className="btn-primary text-base py-4 mb-3">
                  Enter Raffle to Win This Car
                </Link>
              ) : (
                <Link href="/raffles" className="btn-secondary text-base py-4 mb-3">
                  Browse Active Raffles
                </Link>
              )}
              <Link href="/contact" className="btn-ghost text-sm text-center">
                Enquire About This Vehicle
              </Link>
            </div>
          </div>
        </div>
      </div>

      {vehicle.features?.length > 0 && (
        <Section dark>
          <h2 className="text-2xl font-bold text-white mb-6">Key Features</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {vehicle.features.map((f) => (
              <li key={f} className="flex items-center gap-3 text-dark-100">
                <CheckCircle2 className="w-5 h-5 text-brand-500 flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
