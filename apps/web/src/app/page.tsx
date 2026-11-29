import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { HeroSection } from '@/components/sections/HeroSection';
import { StatsBar } from '@/components/sections/StatsBar';
import { VehicleCard } from '@/components/sections/VehicleCard';
import { HowItWorksSection } from '@/components/sections/HowItWorksSection';
import { TestimonialsSection } from '@/components/sections/TestimonialsSection';
import { Section, SectionHeader } from '@/components/ui/Section';
import { RaffleCard } from '@/components/sections/RaffleCard';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle, ApiCampaign } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

async function getData() {
  const [raffles, vehicles, campaigns] = await Promise.allSettled([
    api.get<Raffle[]>('/raffles'),
    api.get<ApiVehicle[]>('/vehicles'),
    api.get<ApiCampaign[]>('/campaigns'),
  ]);
  return {
    raffles:   raffles.status   === 'fulfilled' ? raffles.value   : [] as Raffle[],
    vehicles:  vehicles.status  === 'fulfilled' ? vehicles.value  : [] as ApiVehicle[],
    campaigns: campaigns.status === 'fulfilled' ? campaigns.value : [] as ApiCampaign[],
  };
}

export default async function HomePage() {
  const { raffles, vehicles, campaigns } = await getData();

  const activeRaffles  = raffles.filter((r) => r.status === 'ACTIVE').slice(0, 2);
  const featuredVehicles = vehicles.slice(0, 3);
  const activeCampaign = campaigns.find((c) => c.status === 'ACTIVE') ?? null;
  const heroRaffle     = activeRaffles[0] ?? null;

  return (
    <>
      <HeroSection campaign={activeCampaign} raffle={heroRaffle} />
      <StatsBar />

      {featuredVehicles.length > 0 && (
        <Section>
          <div className="flex items-end justify-between mb-12">
            <SectionHeader
              eyebrow="Prize Vehicles"
              title={<>This Month's <span className="gradient-text">Top Prizes</span></>}
              subtitle="Extraordinary vehicles. Extraordinary odds."
            />
            <Link href="/vehicles" className="hidden md:flex items-center gap-2 text-brand-500 hover:text-brand-400 font-semibold text-sm transition-colors">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredVehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
          <div className="mt-6 md:hidden text-center">
            <Link href="/vehicles" className="btn-secondary">View All Vehicles</Link>
          </div>
        </Section>
      )}

      <HowItWorksSection />

      {activeRaffles.length > 0 && (
        <Section dark>
          <div className="flex items-end justify-between mb-12">
            <SectionHeader
              eyebrow="Live Raffles"
              title={<>Enter Now. <span className="gradient-text">Win Today.</span></>}
            />
            <Link href="/raffles" className="hidden md:flex items-center gap-2 text-brand-500 hover:text-brand-400 font-semibold text-sm transition-colors">
              All raffles <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeRaffles.map((r) => <RaffleCard key={r.id} raffle={r} />)}
          </div>
        </Section>
      )}

      <TestimonialsSection />

      <section className="bg-brand-gradient py-20">
        <div className="container-bys text-center">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">Ready to Win?</h2>
          <p className="text-white/80 text-xl mb-8 max-w-xl mx-auto">
            Join our growing community of members. Your dream car is one ticket away.
          </p>
          <Link href="/raffles" className="inline-flex items-center gap-2 bg-white text-brand-600 font-bold px-8 py-4 rounded-xl hover:bg-brand-50 transition-colors text-lg shadow-lg">
            Browse All Raffles <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
