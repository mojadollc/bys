import type { Metadata } from 'next';
import { Car } from 'lucide-react';
import { Section } from '@/components/ui/Section';
import { VehicleCard } from '@/components/sections/VehicleCard';
import { VehicleFilters } from '@/components/sections/VehicleFilters';
import { api } from '@/lib/api';
import type { ApiVehicle } from '@/lib/types/api';

export const metadata: Metadata = { title: 'Prize Vehicles — BYS' };

async function getVehicles(): Promise<ApiVehicle[]> {
  try { return await api.get<ApiVehicle[]>('/vehicles'); }
  catch { return []; }
}

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: { category?: string; condition?: string };
}) {
  const vehicles = await getVehicles();
  const condition = searchParams.condition?.toUpperCase();

  const filtered = vehicles.filter((v) => {
    if (condition && v.condition !== condition) return false;
    return true;
  });

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-6 pb-20">
          <p className="text-brand-500 font-semibold text-xs uppercase tracking-[0.2em] mb-2">Prize Vehicles</p>
          <h1 className="text-3xl md:text-5xl font-black text-white mb-2 md:mb-4">
            Every Vehicle. <span className="gradient-text">One Slot Away.</span>
          </h1>
          <p className="text-dark-100 text-sm md:text-xl max-w-xl">
            {vehicles.length > 0
              ? `${vehicles.length} prize vehicle${vehicles.length !== 1 ? 's' : ''} available to win.`
              : 'Handpicked vehicles available as raffle prizes.'}
          </p>
        </div>
      </div>

      <Section>
        <VehicleFilters total={filtered.length} />
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <Car className="w-12 h-12 text-dark-600 mx-auto mb-4" />
            <p className="text-dark-200">No vehicles match your current filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
        )}
      </Section>
    </>
  );
}
