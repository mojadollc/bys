import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Shield, Trophy, Users, Zap, CheckCircle2 } from 'lucide-react';
import { Countdown } from '@/components/ui/Countdown';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatsBar } from '@/components/sections/StatsBar';
import { TestimonialsSection } from '@/components/sections/TestimonialsSection';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';

export const dynamic = 'force-dynamic';

async function getData() {
  const [raffles, vehicles] = await Promise.allSettled([
    api.get<Raffle[]>('/raffles'),
    api.get<ApiVehicle[]>('/vehicles'),
  ]);
  return {
    raffles:  raffles.status  === 'fulfilled' ? raffles.value  : [] as Raffle[],
    vehicles: vehicles.status === 'fulfilled' ? vehicles.value : [] as ApiVehicle[],
  };
}

export default async function HomePage() {
  const { raffles, vehicles } = await getData();
  const activeRaffles = raffles.filter((r) => r.status === 'ACTIVE');
  const heroRaffle    = activeRaffles[0] ?? null;
  const heroVehicle   = heroRaffle ? vehicles.find((v) => v.raffleId === heroRaffle.id) ?? vehicles[0] : vehicles[0];
  const heroImage     = heroVehicle?.imageUrls?.[0] ?? 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1400&q=80';
  const ticketPrice   = heroRaffle ? Number(heroRaffle.ticketPrice) : null;
  const raffleHref    = heroRaffle ? `/raffles/${heroRaffle.id}` : '/raffles';

  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-end overflow-hidden bg-dark-900">
        {/* Full-bleed vehicle image */}
        <div className="absolute inset-0">
          <Image
            src={heroImage}
            alt={heroVehicle ? `${heroVehicle.year} ${heroVehicle.make} ${heroVehicle.model}` : 'Prize Vehicle'}
            fill
            className="object-cover object-center"
            priority
            unoptimized
          />
          {/* Dark gradient overlay — heavier at bottom for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-dark-900/60 to-dark-900/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-dark-900/80 via-transparent to-transparent" />
        </div>

        <div className="relative z-10 container-bys w-full pb-16 pt-[calc(var(--nav-height)+4rem)]">
          <div className="max-w-xl">
            {/* Live badge */}
            <div className="flex items-center gap-2 mb-5">
              <span className="flex items-center gap-1.5 badge-green text-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Raffle
              </span>
              {heroRaffle && (
                <span className="text-dark-200 text-sm">{heroRaffle.soldTickets} / {heroRaffle.maxTickets} slots taken</span>
              )}
            </div>

            {/* Prize name */}
            <h1 className="text-5xl sm:text-6xl font-black text-white leading-[1.05] mb-3">
              {heroVehicle
                ? <>{heroVehicle.year} {heroVehicle.make}<br /><span className="gradient-text">{heroVehicle.model}</span></>
                : <>Win Your <span className="gradient-text">Dream Car</span></>
              }
            </h1>

            {/* Prize value */}
            {heroVehicle && (
              <p className="text-dark-100 text-lg mb-5">
                Prize value:{' '}
                <span className="text-white font-bold">
                  ₱{(heroVehicle.priceCents / 100).toLocaleString('en-PH')}
                </span>
              </p>
            )}

            {/* Ticket price + countdown */}
            <div className="flex flex-wrap items-center gap-6 mb-7">
              {ticketPrice && (
                <div className="bg-brand-500/20 border border-brand-500/40 rounded-2xl px-5 py-3">
                  <p className="text-brand-300 text-xs uppercase tracking-widest mb-0.5">Ticket Price</p>
                  <p className="text-white text-3xl font-black">₱{ticketPrice.toLocaleString('en-PH')}</p>
                </div>
              )}
              {heroRaffle && (
                <div>
                  <p className="text-dark-200 text-xs uppercase tracking-widest mb-1">Draw closes in</p>
                  <Countdown target={heroRaffle.drawDate} />
                </div>
              )}
            </div>

            {/* Slot progress */}
            {heroRaffle && (
              <div className="mb-7">
                <ProgressBar sold={heroRaffle.soldTickets} max={heroRaffle.maxTickets} />
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-wrap gap-3">
              <Link href={raffleHref} className="btn-primary text-base px-8 py-4">
                <Zap className="w-5 h-5" />
                Pick Your Slot{ticketPrice ? ` — ₱${ticketPrice.toLocaleString('en-PH')}` : ''}
              </Link>
              <Link href="/vehicles" className="btn-secondary text-base px-8 py-4">
                View All Prizes <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Trust pills */}
            <div className="flex flex-wrap gap-4 mt-7 text-sm text-dark-200">
              {[
                { icon: Shield,  text: 'Licensed & Regulated' },
                { icon: Trophy,  text: 'Live Verified Draws' },
                { icon: Users,   text: '180,000+ Members' },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="flex items-center gap-1.5">
                  <Icon className="w-4 h-4 text-brand-500" /> {text}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <StatsBar />

      {/* ── ACTIVE RAFFLES — slot-first layout ───────────────────────────── */}
      {activeRaffles.length > 0 && (
        <section className="bg-dark-900 py-16">
          <div className="container-bys">
            <div className="flex items-center justify-between mb-10">
              <div>
                <p className="text-brand-500 text-sm font-semibold uppercase tracking-widest mb-1">Live Now</p>
                <h2 className="text-3xl font-black text-white">Active Raffles</h2>
              </div>
              <Link href="/raffles" className="flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm font-semibold transition-colors">
                All raffles <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-6">
              {activeRaffles.slice(0, 3).map((raffle) => {
                const vehicle = vehicles.find((v) => v.raffleId === raffle.id);
                const img     = vehicle?.imageUrls?.[0] ?? 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
                const price   = Number(raffle.ticketPrice);
                const pct     = Math.min(100, Math.round((raffle.soldTickets / raffle.maxTickets) * 100));
                const spotsLeft = raffle.maxTickets - raffle.soldTickets;

                return (
                  <div key={raffle.id} className="card overflow-hidden">
                    <div className="flex flex-col md:flex-row">
                      {/* Vehicle image */}
                      <div className="relative md:w-72 lg:w-96 aspect-[16/9] md:aspect-auto flex-shrink-0">
                        <Image src={img} alt={raffle.title} fill className="object-cover" unoptimized />
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-dark-800/60 hidden md:block" />
                        {vehicle && (
                          <div className="absolute bottom-3 left-3 right-3">
                            <p className="text-white font-bold text-sm drop-shadow">{vehicle.year} {vehicle.make} {vehicle.model}</p>
                            <p className="text-brand-400 text-xs font-semibold drop-shadow">
                              ₱{(vehicle.priceCents / 100).toLocaleString('en-PH')} value
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Info + action */}
                      <div className="flex-1 p-6 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <h3 className="text-white font-bold text-xl">{raffle.title}</h3>
                            <span className="badge-green flex-shrink-0">LIVE</span>
                          </div>
                          <p className="text-dark-100 text-sm mb-4 line-clamp-2">{raffle.description}</p>

                          {/* Slot progress */}
                          <div className="mb-3">
                            <div className="flex justify-between text-xs text-dark-200 mb-1.5">
                              <span>{raffle.soldTickets.toLocaleString()} slots taken</span>
                              <span className={spotsLeft < 20 ? 'text-red-400 font-semibold' : 'text-emerald-400'}>
                                {spotsLeft.toLocaleString()} left
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-dark-600 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${pct > 80 ? 'bg-red-500' : 'bg-brand-gradient-bar'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Draw countdown */}
                          <div className="flex items-center gap-2 text-xs text-dark-200">
                            <span>Draw closes:</span>
                            <Countdown target={raffle.drawDate} compact />
                          </div>
                        </div>

                        {/* Price + CTA */}
                        <div className="flex items-center justify-between gap-4 pt-4 border-t border-dark-500">
                          <div>
                            <p className="text-dark-300 text-xs">Per ticket</p>
                            <p className="text-white text-2xl font-black">₱{price.toLocaleString('en-PH')}</p>
                          </div>
                          <Link href={`/raffles/${raffle.id}`} className="btn-primary px-6 py-3">
                            <Zap className="w-4 h-4" /> Pick a Slot
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <section className="bg-dark-800 border-y border-dark-500 py-16">
        <div className="container-bys">
          <div className="text-center mb-10">
            <p className="text-brand-500 text-sm font-semibold uppercase tracking-widest mb-2">Simple Process</p>
            <h2 className="text-3xl font-black text-white">How It Works</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { n: '1', title: 'Choose a Raffle',    desc: 'Browse active raffles and pick the prize you want to win.',          icon: '🎯' },
              { n: '2', title: 'Pick Your Slot',     desc: 'Select an available slot number from the grid — yours instantly.',   icon: '🎟️' },
              { n: '3', title: 'Watch the Live Draw', desc: 'Draw day is streamed live. Every slot is entered fairly.',           icon: '📺' },
              { n: '4', title: 'Collect Your Prize', desc: 'Win and we deliver your vehicle straight to your door.',             icon: '🏆' },
            ].map(({ n, title, desc, icon }) => (
              <div key={n} className="relative bg-dark-900 border border-dark-500 rounded-2xl p-6 hover:border-brand-500/40 transition-colors">
                <div className="text-3xl mb-3">{icon}</div>
                <div className="absolute top-4 right-4 text-dark-600 font-black text-4xl leading-none select-none">{n}</div>
                <h3 className="text-white font-bold mb-2">{title}</h3>
                <p className="text-dark-200 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TestimonialsSection />

      {/* ── BOTTOM CTA ───────────────────────────────────────────────────── */}
      <section className="bg-brand-gradient py-20">
        <div className="container-bys text-center">
          <div className="flex justify-center gap-3 mb-5">
            {[CheckCircle2, Shield, Trophy].map((Icon, i) => (
              <div key={i} className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Icon className="w-5 h-5 text-white" />
              </div>
            ))}
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">Ready to Win?</h2>
          <p className="text-white/80 text-xl mb-8 max-w-lg mx-auto">
            Pick your slot now. Your dream car is one ticket away.
          </p>
          <Link href="/raffles" className="inline-flex items-center gap-2 bg-white text-brand-600 font-bold px-8 py-4 rounded-xl hover:bg-brand-50 transition-colors text-lg shadow-lg">
            Browse All Raffles <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
