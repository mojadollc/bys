import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Fuel, Gauge, Settings, Users, Calendar, Tag } from 'lucide-react';
import { VEHICLES } from '@/lib/data/vehicles';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { Section } from '@/components/ui/Section';
import { formatPrice, formatMileage } from '@/lib/utils';

export async function generateStaticParams() {
  return VEHICLES.map((v) => ({ id: v.id }));
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const v = VEHICLES.find((v) => v.id === params.id);
  if (!v) return { title: 'Vehicle Not Found' };
  return { title: `${v.year} ${v.make} ${v.model}` };
}

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const vehicle = VEHICLES.find((v) => v.id === params.id);
  if (!vehicle) notFound();

  const specs = [
    { icon: Fuel,     label: 'Fuel Type',     value: vehicle.fuelType },
    { icon: Settings, label: 'Transmission',  value: vehicle.transmission },
    { icon: Gauge,    label: 'Mileage',        value: formatMileage(vehicle.mileage) },
    { icon: Users,    label: 'Seats',          value: `${vehicle.seats} seats` },
    { icon: Tag,      label: 'Engine',         value: vehicle.engine },
    { icon: Calendar, label: 'Year',           value: String(vehicle.year) },
  ];

  return (
    <>
      <div className="pt-[var(--nav-height)] bg-dark-900">
        <div className="container-bys py-6">
          <Link href="/vehicles" className="inline-flex items-center gap-2 text-dark-100 hover:text-white text-sm transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Vehicles
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Image */}
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-dark-700">
              <Image
                src={vehicle.images[0]}
                alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                fill
                className="object-cover"
                priority
                unoptimized
              />
              {vehicle.badge && (
                <div className="absolute top-4 left-4">
                  <Badge label={vehicle.badge} variant={badgeVariantForStatus(vehicle.badge)} />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <Badge label={vehicle.condition} variant={badgeVariantForStatus(vehicle.condition)} />
                <Badge label={vehicle.category} variant="gray" />
              </div>
              <h1 className="text-4xl font-black text-white mb-1">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h1>
              <p className="text-dark-100 text-lg mb-4">{vehicle.trim}</p>
              <p className="text-dark-100 leading-relaxed mb-6">{vehicle.description}</p>

              {/* Prize value */}
              <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5 mb-6">
                <p className="text-dark-200 text-sm mb-1">Prize Value</p>
                <p className="text-4xl font-black text-white">{formatPrice(vehicle.price)}</p>
                <p className="text-dark-200 text-sm mt-1">Colour: {vehicle.color}</p>
              </div>

              {/* CTA */}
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

      <Section dark>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Specs */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-6">Specifications</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {specs.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 bg-dark-700 border border-dark-500 rounded-xl p-4">
                  <div className="w-9 h-9 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-brand-500" />
                  </div>
                  <div>
                    <p className="text-dark-200 text-xs">{label}</p>
                    <p className="text-white font-semibold text-sm">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-6">Key Features</h2>
            <ul className="space-y-3">
              {vehicle.features.map((f) => (
                <li key={f} className="flex items-center gap-3 text-dark-100">
                  <CheckCircle2 className="w-5 h-5 text-brand-500 flex-shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </>
  );
}
