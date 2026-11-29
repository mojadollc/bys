import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Shield, Trophy, Users, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Countdown } from '@/components/ui/Countdown';
import { Section } from '@/components/ui/Section';
import { SlotGridSection } from '@/components/sections/SlotGridSection';
import { formatDate } from '@/lib/utils';

function formatPrice(amount: number | string) {
  return `₱${Number(amount).toLocaleString('en-PH')}`;
}

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Raffle Details' };

async function getRaffle(id: string): Promise<Raffle | null> {
  try { return await api.get<Raffle>(`/raffles/${id}`); }
  catch { return null; }
}

async function getVehicleForRaffle(raffleId: string): Promise<ApiVehicle | null> {
  try {
    const vehicles = await api.get<ApiVehicle[]>('/vehicles');
    return vehicles.find((v) => v.raffleId === raffleId) ?? null;
  } catch { return null; }
}

export default async function RaffleDetailPage({ params }: { params: { id: string } }) {
  const [raffle, vehicle] = await Promise.all([
    getRaffle(params.id),
    getVehicleForRaffle(params.id),
  ]);
  const image = vehicle?.imageUrls?.[0] ?? 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&q=80';
  const priceDisplay = vehicle ? `₱${(vehicle.priceCents / 100).toLocaleString('en-PH')}` : null;

  if (!raffle) {
    return (
      <div className="pt-[var(--nav-height)] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-dark-200 text-lg mb-4">Raffle not found or API unavailable.</p>
          <Link href="/raffles" className="btn-primary">Browse Raffles</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="pt-[var(--nav-height)] bg-dark-900">
        <div className="container-bys py-6">
          <Link href="/raffles" className="inline-flex items-center gap-2 text-dark-100 hover:text-white text-sm transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Raffles
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
            {/* Left — image + details */}
            <div className="lg:col-span-3 space-y-6">
              <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-dark-700">
                <Image src={image} alt={raffle.title} fill className="object-cover" priority unoptimized />
                <div className="absolute inset-0 bg-card-gradient" />
                <div className="absolute top-4 left-4">
                  <Badge label={raffle.status} variant={raffle.status === 'ACTIVE' ? 'green' : 'gray'} />
                </div>
              </div>

              <div>
                <h1 className="text-3xl font-black text-white mb-2">{raffle.title}</h1>
                <p className="text-dark-100 leading-relaxed">{raffle.description}</p>
              </div>

              {vehicle && (
                <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5">
                  <h3 className="text-white font-bold mb-3">Prize Vehicle</h3>
                  <div className="flex items-center gap-4">
                    {vehicle.imageUrls?.[0] && (
                      <div className="relative w-20 h-14 rounded-xl overflow-hidden bg-dark-700 flex-shrink-0">
                        <Image src={vehicle.imageUrls[0]} alt={vehicle.model} fill className="object-cover" unoptimized />
                      </div>
                    )}
                    <div>
                      <p className="text-white font-semibold">{vehicle.year} {vehicle.make} {vehicle.model}</p>
                      <p className="text-dark-100 text-sm">{vehicle.trim}</p>
                      {priceDisplay && <p className="text-brand-400 font-bold">{priceDisplay}</p>}
                    </div>
                    <Link href={`/vehicles/${vehicle.id}`} className="ml-auto btn-ghost text-xs">View →</Link>
                  </div>
                </div>
              )}

              {/* Trust row */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { icon: Shield, label: 'Licensed Draw' },
                  { icon: Trophy, label: 'Certified Fair' },
                  { icon: Users,  label: 'Live Streamed' },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="bg-dark-800 border border-dark-500 rounded-xl p-4 text-center">
                    <Icon className="w-5 h-5 text-brand-500 mx-auto mb-2" />
                    <p className="text-dark-100 text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — raffle info panel */}
            <div className="lg:col-span-2">
              <div className="sticky top-[calc(var(--nav-height)+1rem)] card p-6 space-y-5">
                <div>
                  <p className="text-dark-200 text-sm mb-1">Ticket Price</p>
                  <p className="text-4xl font-black text-white">{formatPrice(raffle.ticketPrice)}</p>
                </div>

                <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} />

                {raffle.status === 'ACTIVE' && (
                  <div>
                    <p className="text-dark-200 text-xs mb-2">Draw closes</p>
                    <Countdown target={raffle.drawDate} />
                  </div>
                )}

                <div className="divider" />

                <div className="space-y-2 text-sm text-dark-100">
                  <div className="flex justify-between">
                    <span>Draw Date</span>
                    <span className="text-white">{formatDate(raffle.drawDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Max Tickets</span>
                    <span className="text-white">{raffle.maxTickets.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status</span>
                    <Badge label={raffle.status} variant={raffle.status === 'ACTIVE' ? 'green' : 'gray'} />
                  </div>
                </div>

                <Link href="/faq" className="btn-ghost w-full text-sm text-center">
                  How does it work?
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slot grid — full width below the fold */}
      {raffle.status === 'ACTIVE' && (
        <Section dark>
          <SlotGridSection
            raffleId={raffle.id}
            ticketPrice={Number(raffle.ticketPrice)}
          />
        </Section>
      )}

      {/* Draw Mechanics */}
      {raffle.mechanics?.length ? (
        <Section>
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-brand-500" />
              </div>
              <div>
                <p className="text-brand-500 text-xs font-semibold uppercase tracking-widest">How It Works</p>
                <h2 className="text-2xl font-bold text-white">Draw Mechanics</h2>
              </div>
            </div>
            <div className="space-y-0">
              {raffle.mechanics.map((m, i, arr) => (
                <div key={m.step} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
                      <span className="text-brand-500 font-black text-xs font-mono">{m.step}</span>
                    </div>
                    {i < arr.length - 1 && <div className="w-px flex-1 bg-dark-600 my-1" />}
                  </div>
                  <div className="pb-6">
                    <h4 className="text-white font-semibold mb-1">{m.title}</h4>
                    <p className="text-dark-100 text-sm leading-relaxed">{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>
      ) : null}
    </>
  );
}
