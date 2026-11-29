import type { Metadata } from 'next';
import { Zap } from 'lucide-react';
import { Section } from '@/components/ui/Section';
import { RaffleCard } from '@/components/sections/RaffleCard';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';

export const metadata: Metadata = { title: 'Active Raffles — BYS' };

async function getRaffles(): Promise<Raffle[]> {
  try { return await api.get<Raffle[]>('/raffles'); }
  catch { return []; }
}

export default async function RafflesPage() {
  const raffles = await getRaffles();
  const active = raffles.filter((r) => r.status === 'ACTIVE');
  const others = raffles.filter((r) => r.status !== 'ACTIVE');

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <p className="text-brand-500 font-semibold text-xs uppercase tracking-[0.2em] mb-3">Live Raffles</p>
          <h1 className="text-5xl font-black text-white mb-4">
            Sumali. Manalo. <span className="gradient-text">Magmaneho.</span>
          </h1>
          <p className="text-dark-100 text-xl max-w-xl">
            Lahat ng aktibong raffle ay independently audited. Bawat draw ay live-streamed at pampubliko.
          </p>
          {active.length > 0 && (
            <div className="flex items-center gap-2 mt-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-sm font-semibold">{active.length} active raffle{active.length !== 1 ? 's' : ''} ngayon</span>
            </div>
          )}
        </div>
      </div>

      <Section>
        {raffles.length === 0 ? (
          <div className="text-center py-24">
            <Zap className="w-12 h-12 text-dark-600 mx-auto mb-4" />
            <p className="text-dark-200 text-lg mb-2">Wala pang available na raffle.</p>
            <p className="text-dark-400 text-sm">Bumalik muli — bagong raffle bawat buwan.</p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <div className="mb-14">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Raffles
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {active.map((r) => <RaffleCard key={r.id} raffle={r} />)}
                </div>
              </div>
            )}
            {others.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-dark-300 mb-6">Past Raffles</h2>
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
