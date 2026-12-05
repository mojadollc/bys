import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Shield, Trophy, Users, Zap, CheckCircle2, Star, Play } from 'lucide-react';
import { Countdown } from '@/components/ui/Countdown';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';
import { TESTIMONIALS } from '@/lib/data/content';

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
  const heroVehicle   = heroRaffle ? vehicles.find((v) => v.raffleId === heroRaffle.id) ?? null : vehicles[0] ?? null;
  const heroImage     = heroRaffle?.imageUrl || heroVehicle?.imageUrls?.[0] || vehicles[0]?.imageUrls?.[0] || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1400&q=80';
  const ticketPrice   = heroRaffle ? Number(heroRaffle.ticketPrice) : null;
  const raffleHref    = heroRaffle ? `/raffles/${heroRaffle.id}` : '/raffles';

  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[70vh] flex items-center overflow-hidden bg-dark-900">
        <div className="absolute inset-0">
          <Image
            src={heroImage}
            alt={heroVehicle ? `${heroVehicle.year} ${heroVehicle.make} ${heroVehicle.model}` : heroRaffle?.title ?? 'Prize Vehicle'}
            fill className="object-cover object-center" priority unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-dark-900/70 to-dark-900/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-dark-900/90 via-dark-900/40 to-transparent" />
        </div>

        {/* Floating accent lines */}
        <div className="absolute top-0 left-0 w-px h-full bg-gradient-to-b from-transparent via-brand-500/20 to-transparent" />

        {/* Promo girl — absolute right side */}
        <div className="absolute bottom-0 right-0 lg:right-[6%] h-full flex items-end pointer-events-none z-[1]" aria-hidden="true">
          <Image
            src="/imggirlpromo.png"
            alt=""
            width={360}
            height={520}
            className="object-contain object-bottom opacity-95 drop-shadow-2xl select-none"
            priority
            unoptimized
          />
        </div>

        <div className="relative z-10 container-bys w-full pb-10 pt-[calc(var(--nav-height)+0.5rem)]">
          <div className="max-w-2xl mx-auto text-center">
            {/* Live pill */}
            <div className="inline-flex items-center gap-2 bg-dark-800/80 backdrop-blur-sm border border-dark-500 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Live Raffle</span>
              {heroRaffle && (
                <span className="text-dark-300 text-xs border-l border-dark-500 pl-2 ml-1">
                  {heroRaffle.soldTickets.toLocaleString()} / {heroRaffle.maxTickets.toLocaleString()} slots taken
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white leading-[0.95] mb-4 tracking-tight">
              {heroRaffle ? (
                heroVehicle ? (
                  <>
                    {heroVehicle.year}{' '}
                    {heroVehicle.make}{' '}
                    <span className="gradient-text">{heroVehicle.model}</span>
                  </>
                ) : (
                  <span className="gradient-text">{heroRaffle.title}</span>
                )
              ) : (
                <>Win Your <span className="gradient-text">Dream Car</span></>
              )}
            </h1>

            {/* Price + countdown row — centered */}
            <div className="flex flex-wrap items-stretch justify-center gap-4 mb-6">
              {ticketPrice && (
                <div className="relative flex-shrink-0">
                  {/* Starburst promo badge */}
                  <div className="relative bg-gradient-to-br from-red-500 via-brand-500 to-amber-400 rounded-2xl p-[3px] shadow-[0_0_32px_-4px_rgba(249,115,22,0.8)] animate-pulse-slow">
                    <div className="relative bg-dark-900 rounded-[14px] px-6 py-4 overflow-hidden">
                      {/* Diagonal ribbon top-left */}
                      <div className="absolute -top-1 -left-1 bg-red-500 text-white text-[9px] font-black uppercase tracking-widest px-6 py-0.5 rotate-[-35deg] translate-x-[-22%] translate-y-[60%] shadow-md">
                        HOT DEAL
                      </div>
                      {/* Blinking lights top */}
                      <div className="absolute top-0 left-0 right-0 flex justify-around px-1 pointer-events-none">
                        {['#ef4444','#22c55e','#facc15','#3b82f6','#f97316','#ec4899','#ef4444','#22c55e'].map((col, i) => (
                          <span key={i} className="xmas-hero-bulb" style={{ '--bulb-color': col, animationDelay: `${i * 0.18}s` } as React.CSSProperties} />
                        ))}
                      </div>
                      <div className="mt-3 text-center">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] bg-gradient-to-r from-amber-300 to-brand-400 bg-clip-text text-transparent mb-0.5">Slot Price</p>
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-3xl select-none">🎅</span>
                          <p className="text-4xl font-black bg-gradient-to-r from-white via-amber-200 to-brand-300 bg-clip-text text-transparent drop-shadow">
                            ₱{ticketPrice.toLocaleString('en-PH')}
                          </p>
                        </div>
                        <p className="text-[9px] font-bold text-red-400 uppercase tracking-widest mt-1 animate-pulse">⚡ Limited Slots Only!</p>
                      </div>
                      {/* Blinking lights bottom */}
                      <div className="absolute bottom-0 left-0 right-0 flex justify-around px-1 pointer-events-none">
                        {['#22c55e','#facc15','#ef4444','#ec4899','#3b82f6','#f97316','#22c55e','#facc15'].map((col, i) => (
                          <span key={i} className="xmas-hero-bulb" style={{ '--bulb-color': col, animationDelay: `${i * 0.18 + 0.09}s` } as React.CSSProperties} />
                        ))}
                      </div>
                    </div>
                  </div>
                  {/* Corner star bursts */}
                  <span className="absolute -top-3 -right-3 text-xl animate-spin" style={{ animationDuration: '6s' }}>⭐</span>
                  <span className="absolute -bottom-2 -left-2 text-base animate-spin" style={{ animationDuration: '8s', animationDirection: 'reverse' }}>✨</span>
                </div>
              )}
              {heroRaffle && (
                <div className="bg-dark-800/60 border border-dark-500 rounded-2xl px-5 py-3 backdrop-blur-sm">
                  <p className="text-dark-300 text-[10px] uppercase tracking-[0.2em] mb-1 text-center">Draw closes in</p>
                  <Countdown target={heroRaffle.drawDate} />
                </div>
              )}
            </div>

            {heroRaffle && (
              <div className="mb-6 max-w-sm mx-auto">
                <ProgressBar sold={heroRaffle.soldTickets} max={heroRaffle.maxTickets} />
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 mb-6">
              <Link href={raffleHref} className="btn-primary text-base px-8 py-4 shadow-[0_0_40px_-8px_rgba(249,115,22,0.6)]">
                <Zap className="w-5 h-5" />
                {ticketPrice ? `Pick a Slot — ₱${ticketPrice.toLocaleString('en-PH')}` : 'Pick a Slot'}
              </Link>
            </div>

            <div className="flex flex-wrap justify-center gap-5 text-sm text-slate-300">
              {[
                { icon: Trophy, text: 'Live Verified Draws' },
                { icon: Users,  text: '180,000+ Members' },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="flex items-center gap-1.5">
                  <Icon className="w-4 h-4 text-brand-500" /> {text}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-dark-900 to-transparent" />
      </section>

      {/* ── ACTIVE RAFFLES ───────────────────────────────────────────────── */}
      {activeRaffles.length > 0 && (
        <section style={{ background: '#0f172a' }} className="py-8 md:py-10 pb-24">
          <div className="container-bys">
            <div className="flex items-end justify-between mb-4 md:mb-6">
              <div>
                <p className="text-brand-500 text-xs font-bold uppercase tracking-[0.2em] mb-1 md:mb-2">Live Now</p>
                <h2 className="text-2xl md:text-4xl font-black text-white">Active Raffles</h2>
              </div>
              <Link href="/raffles" className="flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm font-semibold transition-colors group">
                View all <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="space-y-5">
              {activeRaffles.slice(0, 3).map((raffle) => {
                const vehicle  = vehicles.find((v) => v.raffleId === raffle.id);
                const img      = raffle.imageUrl || vehicle?.imageUrls?.[0] || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
                const price    = Number(raffle.ticketPrice);
                const pct      = Math.min(100, Math.round((raffle.soldTickets / raffle.maxTickets) * 100));
                const spotsLeft = raffle.maxTickets - raffle.soldTickets;

                return (
                  <div key={raffle.id} className="group relative rounded-2xl overflow-hidden hover:border-brand-500/40 transition-all duration-300 hover:shadow-[0_0_40px_-12px_rgba(249,115,22,0.3)]" style={{ background: '#1e293b', border: '1px solid #334155' }}>
                    <div className="flex flex-col md:flex-row">
                      <div className="relative md:w-80 lg:w-96 aspect-[16/9] md:aspect-auto flex-shrink-0">
                        <Image src={img} alt={raffle.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" unoptimized />
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#1e293b]/80 hidden md:block" />
                        <div className="absolute top-3 left-3">
                          <span className="badge-green text-xs">● LIVE</span>
                        </div>
                        {vehicle && (
                          <div className="absolute bottom-3 left-3 right-3 hidden md:block">
                            <p className="text-white font-bold text-sm drop-shadow">{vehicle.year} {vehicle.make} {vehicle.model}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 p-6 flex flex-col justify-between gap-4">
                        <div>
                          <h3 className="text-white font-black text-xl mb-1">{raffle.title}</h3>
                          <p className="text-slate-400 text-sm mb-4 line-clamp-2">{raffle.description}</p>

                          <div className="mb-3">
                            <div className="flex justify-between text-xs mb-1.5">
                              <span className="text-slate-400">{raffle.soldTickets.toLocaleString()} slots taken</span>
                              <span className={spotsLeft < 20 ? 'text-red-400 font-bold' : 'text-emerald-400 font-semibold'}>
                                {spotsLeft.toLocaleString()} left
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#334155' }}>
                              <div
                                className={`h-full rounded-full transition-all ${pct > 80 ? 'bg-red-500' : 'bg-gradient-to-r from-brand-600 to-brand-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span>Draw closes:</span>
                            <Countdown target={raffle.drawDate} compact />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 pt-4" style={{ borderTop: '1px solid #334155' }}>
                          <div>
                            <p className="text-slate-500 text-xs">Per slot</p>
                            <p className="text-white text-2xl font-black">₱{price.toLocaleString('en-PH')}</p>
                          </div>
                          <Link href={`/raffles/${raffle.id}`} className="btn-primary px-6 py-3 text-sm">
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

      {/* ── HOW IT WORKS ───────────────────────────────────────────────────── */}
      <section className="relative py-10 md:py-14 overflow-hidden" style={{ background: 'linear-gradient(135deg, #c2570a 0%, #ea6c0a 30%, #f97316 60%, #fb923c 100%)' }}>
        {/* Radial light burst from center */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(255,255,255,0.12) 0%, transparent 70%)' }} />
        {/* Subtle dot grid overlay */}
        <div className="absolute inset-0 opacity-[0.07] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        {/* Top + bottom edge fade to blend with adjacent sections */}
        <div className="absolute top-0 left-0 right-0 h-8 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,0.5), transparent)' }} />
        <div className="absolute bottom-0 left-0 right-0 h-8 pointer-events-none" style={{ background: 'linear-gradient(to top, rgba(15,23,42,0.5), transparent)' }} />

        <div className="relative container-bys">
          <div className="text-center mb-8 md:mb-10">
            <span className="inline-block bg-white/20 backdrop-blur-sm text-white text-xs font-black uppercase tracking-[0.25em] px-4 py-1.5 rounded-full mb-3 border border-white/30">
              Simple Process
            </span>
            <h2 className="text-3xl md:text-5xl font-black text-white drop-shadow-lg">How It Works</h2>
            <p className="text-orange-100 mt-2 md:mt-3 max-w-md mx-auto text-sm md:text-base">Four steps from slot purchase to driving your dream car home.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
            {[
              { n: '01', title: 'Choose a Raffle',     desc: 'Browse active raffles and pick the prize vehicle you want to win.',        icon: '🎯' },
              { n: '02', title: 'Pick Your Slot',      desc: 'Select an available slot number from the grid — yours instantly.',          icon: '🎟️' },
              { n: '03', title: 'Watch the Live Draw', desc: 'Draw day is streamed live on Facebook & YouTube. Every slot is entered.',   icon: '📺' },
              { n: '04', title: 'Collect Your Prize',  desc: 'Win and we arrange full delivery of your vehicle to your door, anywhere in the Philippines.', icon: '🏆' },
            ].map(({ n, title, desc, icon }, idx) => (
              <div key={n} className="relative group">
                {/* Connector arrow between cards — desktop only */}
                {idx < 3 && (
                  <div className="hidden md:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10 items-center justify-center w-6 h-6 rounded-full bg-white/30 border border-white/50 shadow-md">
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5h6M6 2l3 3-3 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}
                <div className="relative rounded-2xl p-4 md:p-6 h-full flex flex-col gap-2 md:gap-3 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl"
                  style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(8px)' }}>
                  {/* Step number watermark */}
                  <div className="absolute top-3 right-3 md:top-4 md:right-4 font-black text-3xl md:text-5xl leading-none select-none" style={{ color: 'rgba(255,255,255,0.15)' }}>{n}</div>
                  {/* Icon */}
                  <div className="text-3xl md:text-4xl">{icon}</div>
                  {/* Title */}
                  <h3 className="text-white font-black text-sm md:text-lg leading-tight">{title}</h3>
                  {/* Desc */}
                  <p className="text-orange-100 text-xs md:text-sm leading-relaxed flex-1">{desc}</p>
                  {/* Bottom accent line */}
                  <div className="h-0.5 rounded-full mt-1" style={{ background: 'rgba(255,255,255,0.35)' }} />
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-7">
            <Link href="/trust"
              className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 border border-white/40 text-white font-semibold text-sm px-5 py-2.5 rounded-full transition-all backdrop-blur-sm">
              <Play className="w-4 h-4" /> Learn more about our draw process
            </Link>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ─────────────────────────────────────────────────── */}
      <section style={{ background: '#0f172a' }} className="py-8 md:py-10">
        <div className="container-bys">
          <div className="text-center mb-6 md:mb-8">
            <p className="text-brand-500 text-xs font-bold uppercase tracking-[0.2em] mb-2 md:mb-3">Real Winners</p>
            <h2 className="text-2xl md:text-4xl font-black text-white">Every Raffle Has a Winner</h2>
            <p className="text-slate-400 mt-3">Here are some of theirs.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {TESTIMONIALS.map((t) => (
              <div key={t.id} className="rounded-2xl p-5 flex flex-col gap-4 transition-colors" style={{ background: '#1e293b', border: '1px solid #334155' }}>
                <div className="flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-brand-500 text-brand-500" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed flex-1">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3 pt-3" style={{ borderTop: '1px solid #334155' }}>
                  <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover" />
                  <div>
                    <p className="text-white font-semibold text-sm">{t.name}</p>
                    <p className="text-brand-400 text-xs">{t.vehicle}</p>
                    <p className="text-slate-500 text-xs">{t.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST STRIP ──────────────────────────────────────────────────── */}
      <section className="border-y py-8" style={{ background: '#1e293b', borderColor: '#334155' }}>
        <div className="container-bys">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { icon: Trophy,       title: '100% Winner Guarantee',   desc: 'Every raffle has a winner — guaranteed. If cancelled, every slot holder receives a full refund within 5 business days.' },
              { icon: CheckCircle2, title: 'Live & Verifiable Draws', desc: 'Every draw is streamed live on Facebook & YouTube. SHA-256 hash published before every draw for independent verification.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-6 h-6 text-brand-500" />
                </div>
                <div>
                  <h3 className="text-white font-bold mb-1">{title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ───────────────────────────────────────────────────── */}
      <section className="relative py-10 md:py-12 overflow-hidden" style={{ background: '#0f172a' }}>
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/10 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-brand-500/5 rounded-full blur-3xl" />
        <div className="relative container-bys text-center">
          <p className="text-brand-500 text-xs font-bold uppercase tracking-[0.2em] mb-3 md:mb-4">Ready to Win?</p>
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-white mb-4 md:mb-5 leading-tight">
            One Slot.<br />
            <span className="gradient-text">One Winner.</span>
          </h2>
          <p className="text-slate-400 text-base md:text-xl mb-8 md:mb-10 max-w-lg mx-auto">
            Your dream car is waiting. Pick a slot today and be the next winner.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/raffles" className="btn-primary text-lg px-10 py-4 shadow-[0_0_60px_-10px_rgba(249,115,22,0.5)]">
              <Zap className="w-5 h-5" /> Pick a Slot
            </Link>
            <Link href="/trust" className="btn-secondary text-lg px-10 py-4">
              <Shield className="w-5 h-5" /> Why BYS?
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
