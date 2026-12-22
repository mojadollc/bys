import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Shield, Trophy, Users, Medal, Hash, ShieldCheck, ChevronDown } from 'lucide-react';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Countdown } from '@/components/ui/Countdown';
import { SlotGridSection } from '@/components/sections/SlotGridSection';
import { RaffleTracker } from '@/components/sections/RaffleTracker';
import { formatDate } from '@/lib/utils';

function formatPrice(amount: number | string) {
  return `₱${Number(amount).toLocaleString('en-PH')}`;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const raffle = await getRaffle(params.id);
  if (!raffle) return { title: 'Raffle Not Found' };

  const title = `${raffle.title} — Buy a Slot | MyLuckyWheels Philippines`;
  const description = `Join the "${raffle.title}" raffle at MyLuckyWheels. Pick your lucky slot for ₱${Number(raffle.ticketPrice).toLocaleString('en-PH')}, watch the live draw, and win. DTI-registered & 100% legit online raffle Philippines.`;
  const image = raffle.imageUrl || 'https://myluckywheels.com/og-image.jpg';
  const url = `https://myluckywheels.com/raffles/${raffle.id}`;

  return {
    title,
    description,
    keywords: [
      raffle.title,
      'online raffle Philippines',
      'car raffle Philippines',
      'buy raffle ticket online Philippines',
      'win a car Philippines',
      'live draw raffle Philippines',
      'DTI registered raffle',
      'MyLuckyWheels',
    ],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: 'MyLuckyWheels',
      images: [{ url: image, width: 1200, height: 630, alt: raffle.title }],
      type: 'website',
      locale: 'en_PH',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

async function getRaffle(id: string): Promise<Raffle | null> {
  try {
    const raffle = await api.get<Raffle>(`/raffles/${id}`);
    return raffle.status === 'DRAFT' ? null : raffle;
  } catch { return null; }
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

  const image = raffle.imageUrl || vehicle?.imageUrls?.[0] || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&q=80';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: raffle.title,
    description: raffle.description,
    url: `https://myluckywheels.com/raffles/${raffle.id}`,
    image,
    startDate: raffle.drawDate,
    endDate: raffle.drawDate,
    eventStatus: raffle.status === 'ACTIVE'
      ? 'https://schema.org/EventScheduled'
      : 'https://schema.org/EventCompleted',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    location: {
      '@type': 'VirtualLocation',
      url: 'https://myluckywheels.com',
    },
    organizer: {
      '@type': 'Organization',
      name: 'MyLuckyWheels',
      url: 'https://myluckywheels.com',
    },
    offers: {
      '@type': 'Offer',
      name: 'Raffle Slot',
      price: Number(raffle.ticketPrice),
      priceCurrency: 'PHP',
      availability: raffle.status === 'ACTIVE'
        ? 'https://schema.org/InStock'
        : 'https://schema.org/SoldOut',
      url: `https://myluckywheels.com/raffles/${raffle.id}`,
      validFrom: new Date().toISOString(),
    },
  };

  return (
    <div className="pt-[var(--nav-height)] bg-dark-900 min-h-screen pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="container-bys py-4">
        <Link href="/raffles" className="inline-flex items-center gap-2 text-dark-300 hover:text-white text-sm mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Raffles
        </Link>

        {/* ── TOP: Ticket picker — above the fold ── */}
        <div className="bg-dark-800 border border-dark-500 rounded-2xl overflow-hidden mb-6">

          {/* Compact raffle header */}
          <div className="flex items-center gap-4 px-4 py-3 border-b border-dark-600">
            <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-dark-700 flex-shrink-0">
              <Image src={image} alt={raffle.title} fill className="object-cover" unoptimized />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <Badge label={raffle.status} variant={raffle.status === 'ACTIVE' ? 'green' : 'gray'} />
                <RaffleTracker
                  raffleId={raffle.id}
                  raffleTitle={raffle.title}
                  ticketPrice={Number(raffle.ticketPrice)}
                  raffleImage={raffle.imageUrl || vehicle?.imageUrls?.[0]}
                />
              </div>
              <h1 className="text-white font-black text-base leading-tight truncate">{raffle.title}</h1>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-dark-400 text-xs">per slot</p>
              <p className="text-white font-black text-xl">{formatPrice(raffle.ticketPrice)}</p>
            </div>
          </div>

          {/* Progress + countdown strip — only shown at ≥50% sold */}
          {(() => {
            const pct = raffle.maxTickets > 0 ? (raffle.soldTickets / raffle.maxTickets) * 100 : 0;
            const threshold = (raffle as { countdownThreshold?: number }).countdownThreshold ?? 50;
            if (pct < 50) return null;
            return (
              <div className="px-4 py-3 border-b border-dark-600 space-y-2">
                <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} />
                <div className="flex items-center justify-between text-xs text-dark-300">
                  <span>{raffle.soldTickets.toLocaleString()} / {raffle.maxTickets.toLocaleString()} slots taken</span>
                  {raffle.status === 'ACTIVE' && pct >= threshold && (
                    <div className="flex items-center gap-2">
                      <span>Closes in</span>
                      <Countdown target={raffle.drawDate} compact />
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Slot grid — the main action */}
          {raffle.status === 'ACTIVE' ? (
            <div className="p-4">
              <SlotGridSection
                raffleId={raffle.id}
                ticketPrice={Number(raffle.ticketPrice)}
                mechanics={raffle.mechanics}
              />
            </div>
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-dark-300 text-sm">This raffle is no longer accepting entries.</p>
            </div>
          )}
        </div>

        {/* ── BELOW: Details, prizes, vehicle, trust ── */}
        <div className="flex items-center gap-2 mb-4 text-dark-400">
          <ChevronDown className="w-4 h-4" />
          <span className="text-xs uppercase tracking-widest font-semibold">Raffle Details</span>
          <div className="flex-1 h-px bg-dark-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left — image + info */}
          <div className="lg:col-span-3 space-y-4">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-dark-700">
              <Image src={image} alt={raffle.title} fill className="object-cover" priority unoptimized />
              <div className="absolute inset-0 bg-card-gradient" />
            </div>

            <div>
              <h2 className="text-xl md:text-2xl font-black text-white mb-1">{raffle.title}</h2>
              <p className="text-dark-200 text-sm leading-relaxed">{raffle.description}</p>
            </div>

            {/* Prizes */}
            {raffle.prizes?.length > 0 && (
              <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-400" /> Prizes
                </h3>
                <div className="space-y-3">
                  {raffle.prizes.map((prize, i) => {
                    const tierStyle: Record<string, string> = {
                      grand: 'border-yellow-500/40 bg-yellow-500/5',
                      '1st': 'border-slate-400/30 bg-slate-400/5',
                      '2nd': 'border-amber-600/30 bg-amber-600/5',
                      '3rd': 'border-slate-500/20 bg-slate-500/5',
                      consolation: 'border-dark-500 bg-dark-700',
                    };
                    const tierLabel: Record<string, string> = {
                      grand: 'Grand Prize', '1st': '1st Prize', '2nd': '2nd Prize',
                      '3rd': '3rd Prize', consolation: 'Consolation',
                    };
                    const tierColor: Record<string, string> = {
                      grand: 'text-yellow-400', '1st': 'text-slate-300',
                      '2nd': 'text-amber-500', '3rd': 'text-slate-400', consolation: 'text-dark-200',
                    };
                    return (
                      <div key={i} className={`flex items-center gap-4 rounded-xl border p-3 ${tierStyle[prize.tier] ?? 'border-dark-500 bg-dark-700'}`}>
                        {prize.imageUrl ? (
                          <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-dark-700 flex-shrink-0">
                            <Image src={prize.imageUrl} alt={prize.label} fill className="object-cover" unoptimized />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-dark-700 flex items-center justify-center flex-shrink-0">
                            <Medal className={`w-5 h-5 ${tierColor[prize.tier] ?? 'text-dark-200'}`} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold uppercase tracking-wider ${tierColor[prize.tier] ?? 'text-dark-200'}`}>
                            {tierLabel[prize.tier] ?? prize.tier}
                          </p>
                          <p className="text-white font-semibold text-sm truncate">{prize.label}</p>
                          {prize.description && <p className="text-dark-200 text-xs truncate">{prize.description}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Vehicle */}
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
                  </div>
                  <Link href={`/vehicles/${vehicle.id}`} className="ml-auto btn-ghost text-xs">View →</Link>
                </div>
              </div>
            )}

            {/* Snapshot badge */}
            {raffle.status === 'COMPLETED' && (
              <div className="bg-dark-800 border border-brand-500/20 rounded-2xl p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-5 h-5 text-brand-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-bold mb-0.5">Draw Snapshot Published</p>
                  <p className="text-dark-200 text-xs leading-relaxed">
                    A SHA-256 hash of the ticket pool was recorded before this draw. You can independently verify the result.
                  </p>
                  <a href={`/arena/verify?raffleId=${raffle.id}`}
                    className="inline-flex items-center gap-1.5 mt-2 text-xs text-brand-400 hover:text-brand-300 font-semibold transition-colors">
                    <Hash className="w-3.5 h-3.5" /> Verify this draw
                  </a>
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

          {/* Right — raffle stats (desktop) */}
          <div className="hidden lg:block lg:col-span-2">
            <div className="sticky top-[calc(var(--nav-height)+1rem)] bg-dark-800 border border-dark-500 rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-dark-200 text-sm mb-1">Ticket Price</p>
                <p className="text-4xl font-black text-white">{formatPrice(raffle.ticketPrice)}</p>
              </div>
              {(() => {
                const pct = raffle.maxTickets > 0 ? (raffle.soldTickets / raffle.maxTickets) * 100 : 0;
                const threshold = (raffle as { countdownThreshold?: number }).countdownThreshold ?? 50;
                if (pct < 50) return null;
                return (
                  <>
                    <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} />
                    {raffle.status === 'ACTIVE' && pct >= threshold && (
                      <div>
                        <p className="text-dark-200 text-xs mb-2">Draw closes</p>
                        <Countdown target={raffle.drawDate} />
                      </div>
                    )}
                  </>
                );
              })()}
              <div className="border-t border-dark-600" />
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
  );
}
