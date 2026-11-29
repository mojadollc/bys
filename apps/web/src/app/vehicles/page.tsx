import type { Metadata } from 'next';
import { Section, SectionHeader } from '@/components/ui/Section';
import { VehicleCard } from '@/components/sections/VehicleCard';
import { VehicleFilters } from '@/components/sections/VehicleFilters';
import { api } from '@/lib/api';
import type { ApiVehicle } from '@/lib/types/api';

export const metadata: Metadata = { title: 'Prize Vehicles' };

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
  const category = searchParams.category?.toUpperCase();
  const condition = searchParams.condition?.toUpperCase();

  const filtered = vehicles.filter((v) => {
    if (condition && v.condition !== condition) return false;
    return true;
  });

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Prize Vehicles"
            title={<>Every Car. <span className="gradient-text">One Ticket Away.</span></>}
            subtitle={`${vehicles.length} extraordinary vehicles available as raffle prizes.`}
          />
        </div>
      </div>

      <Section>
        <VehicleFilters total={filtered.length} />
        {filtered.length === 0 ? (
          <div className="text-center py-20 text-dark-200">No vehicles match your filters.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
        )}
      </Section>
    </>
  );
}
