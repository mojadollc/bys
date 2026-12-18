import type { Metadata } from 'next';
import { Car } from 'lucide-react';
import { Section } from '@/components/ui/Section';
import { VehicleCard } from '@/components/sections/VehicleCard';
import { VehicleFilters } from '@/components/sections/VehicleFilters';
import { api } from '@/lib/api';
import type { ApiVehicle } from '@/lib/types/api';

export const metadata: Metadata = {
  title: 'Prize Vehicles — Win a Car Online Philippines | MyLuckyWheels',
  description: 'Browse all prize vehicles up for grabs in MyLuckyWheels online raffles. Win brand-new and pre-owned cars in the Philippines. DTI-registered, live draw, 100% legit.',
  keywords: [
    'win a car Philippines',
    'car raffle Philippines',
    'prize vehicle raffle Philippines',
    'brand new car raffle Philippines',
    'online car raffle Philippines 2025',
    'win car online Philippines',
    'luxury car raffle Philippines',
    'MyLuckyWheels prize vehicles',
  ],
  alternates: { canonical: 'https://myluckywheels.com/vehicles' },
  openGraph: {
    title: 'Prize Vehicles — Win a Car Online Philippines | MyLuckyWheels',
    description: 'Browse cars you can win in our live online raffles. Brand-new and pre-owned vehicles. DTI-registered draws. Join now at myluckywheels.com.',
    url: 'https://myluckywheels.com/vehicles',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Prize Vehicles Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Win a Car in the Philippines — MyLuckyWheels Prize Vehicles',
    description: 'See all cars up for grabs. Buy a raffle slot, watch the live draw, drive home your dream car. 100% legit & DTI-registered.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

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
