import type { Metadata } from 'next';
import { Zap } from 'lucide-react';
import { Section } from '@/components/ui/Section';
import { RaffleCard } from '@/components/sections/RaffleCard';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Active Raffles — Buy Raffle Tickets Online Philippines',
  description:
    'Browse all active online raffles in the Philippines. Pick your lucky slot, pay securely, and watch the live draw. Win a car today at MyLuckyWheels — DTI-registered & 100% legit.',
  keywords: [
    'active raffle Philippines 2025',
    'buy raffle ticket online Philippines',
    'car raffle Philippines',
    'online raffle legit Philippines',
    'live draw raffle Philippines',
    'win a car Philippines',
    'raffle ticket cheap Philippines',
    'DTI registered raffle',
    'MyLuckyWheels raffles',
  ],
  alternates: { canonical: 'https://myluckywheels.com/raffles' },
  openGraph: {
    title: 'Active Raffles — Win a Car Online | MyLuckyWheels Philippines',
    description:
      'Pick your lucky slot from our live car raffles. DTI-registered, transparent, and 100% legit. Join thousands of winners at myluckywheels.com.',
    url: 'https://myluckywheels.com/raffles',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Active Raffles Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Active Raffles — Win a Car Online | MyLuckyWheels Philippines',
    description: 'Pick your lucky slot. Watch the live draw. Win your dream car. 100% legit & DTI-registered.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

async function getRaffles(): Promise<Raffle[]> {
  try { return (await api.get<Raffle[]>('/raffles')).filter((raffle) => raffle.status !== 'DRAFT'); }
  catch { return []; }
}

export default async function RafflesPage() {
  const raffles = await getRaffles();
  const active = raffles.filter((r) => r.status === 'ACTIVE');
  const others = raffles.filter((r) => r.status !== 'ACTIVE');

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-6 pb-20">
          <p className="text-brand-500 font-semibold text-xs uppercase tracking-[0.2em] mb-2">Live Raffles</p>
          <h1 className="text-3xl md:text-5xl font-black text-white mb-2 md:mb-3">
            Join. Win. <span className="gradient-text">Drive.</span>
          </h1>
          <p className="text-white/70 text-sm md:text-lg max-w-xl">
            All active raffles are independently audited. Every draw is live-streamed.
          </p>
          {active.length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-sm font-semibold">{active.length} active raffle{active.length !== 1 ? 's' : ''} now</span>
            </div>
          )}
        </div>
      </div>

      <Section>
        {raffles.length === 0 ? (
          <div className="text-center py-12">
            <Zap className="w-10 h-10 text-dark-600 mx-auto mb-3" />
            <p className="text-dark-200 text-lg mb-2">No raffles available yet.</p>
            <p className="text-dark-400 text-sm">Check back soon — new raffles every month.</p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <div className="mb-6">
                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Raffles
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {active.map((r) => <RaffleCard key={r.id} raffle={r} />)}
                </div>
              </div>
            )}
            {others.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-dark-300 mb-4">Past Raffles</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {others.map((r) => <RaffleCard key={r.id} raffle={r} />)}
                </div>
              </div>
            )}
          </>
        )}
      </Section>
    </>
  );
}
