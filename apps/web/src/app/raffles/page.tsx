import type { Metadata } from 'next';
import { Section, SectionHeader } from '@/components/ui/Section';
import { RaffleCard } from '@/components/sections/RaffleCard';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';

export const metadata: Metadata = { title: 'Active Raffles' };

async function getRaffles(): Promise<Raffle[]> {
  try {
    return await api.get<Raffle[]>('/raffles');
  } catch {
    return [];
  }
}

export default async function RafflesPage() {
  const raffles = await getRaffles();
  const active = raffles.filter((r) => r.status === 'ACTIVE');
  const others = raffles.filter((r) => r.status !== 'ACTIVE');

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Live Raffles"
            title={<>Enter. Win. <span className="gradient-text">Drive.</span></>}
            subtitle="All active raffles are independently audited. Every draw is conducted live and streamed publicly."
          />
        </div>
      </div>

      <Section>
        {raffles.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-dark-200 text-lg mb-4">No raffles available right now.</p>
            <p className="text-dark-300 text-sm">Check back soon — new raffles launch every month.</p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <div className="mb-12">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-slow" />
                  Active Raffles
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {active.map((r) => <RaffleCard key={r.id} raffle={r} />)}
                </div>
              </div>
            )}
            {others.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-white mb-6 text-dark-200">Past Raffles</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
