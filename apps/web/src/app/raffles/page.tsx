import type { Metadata } from 'next';
import { Zap } from 'lucide-react';
import { Section } from '@/components/ui/Section';
import { RaffleCard } from '@/components/sections/RaffleCard';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Active Raffles — BYS' };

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
