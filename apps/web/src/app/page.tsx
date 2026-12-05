import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Shield, Trophy, Zap, CheckCircle2, Star, Play } from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';
import { Countdown } from '@/components/ui/Countdown';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { api } from '@/lib/api';
import type { Raffle } from '@bys/types';
import type { ApiVehicle } from '@/lib/types/api';
import { TESTIMONIALS, TRUST_STATS } from '@/lib/data/content';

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
    <div style={{ background: '#0a0a0a', color: '#f5f5f5' }}>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[60vh] flex items-center overflow-hidden" style={{ paddingTop: 'var(--nav-height)' }}>

        {/* Background image */}
        <div className="absolute inset-0">
          <Image src={heroImage}
            alt={heroVehicle ? `${heroVehicle.year} ${heroVehicle.make} ${heroVehicle.model}` : heroRaffle?.title ?? 'Prize Vehicle'}
            fill className="object-cover object-center" priority unoptimized />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, rgba(10,10,10,0.97) 40%, rgba(10,10,10,0.6) 70%, rgba(10,10,10,0.2) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(10,10,10,1) 0%, transparent 40%)' }} />
        </div>

        {/* Decorative glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[120px] pointer-events-none"
          style={{ background: 'rgba(131,56,236,0.12)' }} />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 rounded-full blur-[80px] pointer-events-none"
          style={{ background: 'rgba(251,86,7,0.1)' }} />

        <div className="relative z-10 container-bys w-full py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">

            {/* ── LEFT: Price + Countdown + Progress + CTAs ── */}
            <div>
              {/* Price + countdown */}
              <div className="flex flex-wrap items-center gap-4 mb-6">
                {/* Per Slot card */}
                <div className="relative rounded-2xl px-5 py-4 border overflow-visible"
                  style={{ background: 'rgba(255,190,11,0.08)', borderColor: 'rgba(255,190,11,0.3)' }}>
                  <img src="https://img.icons8.com/?size=100&id=kEqfK1wJS3Be&format=png&color=000000"
                    alt="santa hat" width={36} height={36}
                    className="absolute -top-5 -left-3 select-none pointer-events-none"
                    style={{ transform: 'rotate(-15deg)' }} />
                  {/* TOP lights */}
                  <div className="absolute top-0 left-3 right-3 flex items-center justify-between pointer-events-none" style={{ height: '0px', transform: 'translateY(-6px)' }}>
                    <div className="absolute left-0 right-0 top-1/2 h-px" style={{ background: 'rgba(255,255,255,0.2)' }} />
                    {(['#FF006E','#FFBE0B','#3A86FF','#FB5607','#8338EC','#FF006E','#FFBE0B','#3A86FF']).map((c, i) => (
                      <span key={i} className="xmas-hero-bulb relative z-10 flex-shrink-0" style={{ '--bulb-color': c, animationDelay: `${i * 0.17}s` } as React.CSSProperties} />
                    ))}
                  </div>
                  {/* BOTTOM lights */}
                  <div className="absolute bottom-0 left-3 right-3 flex items-center justify-between pointer-events-none" style={{ height: '0px', transform: 'translateY(6px)' }}>
                    <div className="absolute left-0 right-0 top-1/2 h-px" style={{ background: 'rgba(255,255,255,0.2)' }} />
                    {(['#8338EC','#FB5607','#3A86FF','#FFBE0B','#FF006E','#8338EC','#FB5607','#3A86FF']).map((c, i) => (
                      <span key={i} className="xmas-hero-bulb relative z-10 flex-shrink-0" style={{ '--bulb-color': c, animationDelay: `${i * 0.17 + 0.5}s` } as React.CSSProperties} />
                    ))}
                  </div>
                  {/* LEFT lights */}
                  <div className="absolute left-0 top-3 bottom-3 flex flex-col items-center justify-between pointer-events-none" style={{ width: '0px', transform: 'translateX(-6px)' }}>
                    <div className="absolute top-0 bottom-0 left-1/2 w-px" style={{ background: 'rgba(255,255,255,0.2)' }} />
                    {(['#FFBE0B','#FF006E','#8338EC','#FB5607']).map((c, i) => (
                      <span key={i} className="xmas-hero-bulb relative z-10 flex-shrink-0" style={{ '--bulb-color': c, animationDelay: `${i * 0.25 + 0.1}s` } as React.CSSProperties} />
                    ))}
                  </div>
                  {/* RIGHT lights */}
                  <div className="absolute right-0 top-3 bottom-3 flex flex-col items-center justify-between pointer-events-none" style={{ width: '0px', transform: 'translateX(6px)' }}>
                    <div className="absolute top-0 bottom-0 left-1/2 w-px" style={{ background: 'rgba(255,255,255,0.2)' }} />
                    {(['#3A86FF','#FFBE0B','#FF006E','#8338EC']).map((c, i) => (
                      <span key={i} className="xmas-hero-bulb relative z-10 flex-shrink-0" style={{ '--bulb-color': c, animationDelay: `${i * 0.25 + 0.3}s` } as React.CSSProperties} />
                    ))}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-0.5 mt-1" style={{ color: '#FFBE0B' }}>Per Slot</p>
                  <p className="text-3xl font-black text-white">
                    ₱{ticketPrice ? ticketPrice.toLocaleString('en-PH') : '100'}
                  </p>
                </div>

                {heroRaffle && (
                  <div className="rounded-2xl px-5 py-3 border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)' }}>
                    <p className="text-xs font-bold uppercase tracking-widest mb-0.5 text-white/40">Draw closes in</p>
                    <Countdown target={heroRaffle.drawDate} />
                  </div>
                )}
              </div>

              {/* Progress */}
              {heroRaffle && (
                <div className="mb-6 max-w-sm">
                  <ProgressBar sold={heroRaffle.soldTickets} max={heroRaffle.maxTickets} />
                </div>
              )}

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 mb-6">
                <Link href={raffleHref}
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white text-base transition-all hover:scale-[1.03] active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', boxShadow: '0 8px 32px rgba(251,86,7,0.4)' }}>
                  <Zap className="w-5 h-5" />
                  {ticketPrice ? `Pick a Slot — ₱${ticketPrice.toLocaleString('en-PH')}` : 'Pick a Slot'}
                </Link>
                <Link href="/trust"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-bold text-white/70 text-base border border-white/10 hover:border-white/20 hover:text-white transition-all"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <Play className="w-4 h-4" /> How It Works
                </Link>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-4 text-sm text-white/40">
                <span className="flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" style={{ color: '#FFBE0B' }} /> Live Verified Draws
                </span>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4" style={{ color: '#8338EC' }} /> DTI Registered
                </span>
              </div>
            </div>

            {/* ── RIGHT: Social proof + Live pill + Headline + Description ── */}
            <div>
              {/* Social proof — avatar strip */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex -space-x-2.5">
                  {[
                    'https://i.pravatar.cc/80?img=11',
                    'https://i.pravatar.cc/80?img=5',
                    'https://i.pravatar.cc/80?img=15',
                  ].map((src, i) => (
                    <img key={i} src={src} alt="member"
                      className="w-8 h-8 rounded-full object-cover"
                      style={{ border: '2px solid #0a0a0a', boxShadow: '0 0 0 1px rgba(255,190,11,0.4)' }} />
                  ))}
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[9px] font-black flex-shrink-0"
                    style={{ border: '2px solid #0a0a0a', background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', boxShadow: '0 0 0 1px rgba(255,190,11,0.4)' }}>
                    +99
                  </div>
                </div>
                <div>
                  <p className="text-white text-xs font-bold leading-tight">180,000+ members</p>
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-2.5 h-2.5" style={{ fill: '#FFBE0B', color: '#FFBE0B' }} />
                    ))}
                    <span className="text-white/40 text-[10px] ml-1">Trusted platform</span>
                  </div>
                </div>
              </div>

              {/* Live pill */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 border"
                style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)' }}>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Live Raffle</span>
                {heroRaffle && (
                  <span className="text-white/40 text-xs border-l border-white/10 pl-2 ml-1">
                    {heroRaffle.soldTickets.toLocaleString()} / {heroRaffle.maxTickets.toLocaleString()} slots taken
                  </span>
                )}
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[0.92] mb-4 tracking-tight">
                {heroRaffle ? (
                  heroVehicle ? (
                    <>
                      WIN THE ALL-NEW{' '}
                      <span style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        {heroVehicle.year} {heroVehicle.make} {heroVehicle.model}!
                      </span>
                    </>
                  ) : (
                    <span style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      {heroRaffle.title}
                    </span>
                  )
                ) : (
                  <>Win Your{' '}
                    <span style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      Dream Car
                    </span>
                  </>
                )}
              </h1>

              <p className="text-white/50 text-base leading-relaxed">
                Pick a slot. Watch the live draw. Drive home your dream vehicle — delivered anywhere in the Philippines.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ── STATS BAR ─────────────────────────────────────────────────────── */}
      <section className="border-y" style={{ background: '#111111', borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="container-bys">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/5">
            {TRUST_STATS.map(({ label, value, icon }) => (
              <div key={label} className="flex flex-col items-center justify-center py-6 px-4 gap-1">
                <span className="text-2xl mb-1">{icon}</span>
                <p className="text-2xl md:text-3xl font-black text-white">{value}</p>
                <p className="text-xs text-white/40 font-medium uppercase tracking-widest text-center">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ACTIVE RAFFLES ────────────────────────────────────────────────── */}
      {activeRaffles.length > 0 && (
        <section className="py-16" style={{ background: '#0a0a0a' }}>
          <div className="container-bys">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] mb-2" style={{ color: '#FB5607' }}>Live Now</p>
                <h2 className="text-3xl md:text-4xl font-black text-white">Active Raffles</h2>
              </div>
              <Link href="/raffles"
                className="flex items-center gap-1.5 text-sm font-semibold transition-colors group"
                style={{ color: '#FFBE0B' }}>
                View all <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="space-y-4">
              {activeRaffles.slice(0, 3).map((raffle) => {
                const vehicle   = vehicles.find((v) => v.raffleId === raffle.id);
                const img       = raffle.imageUrl || vehicle?.imageUrls?.[0] || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
                const price     = Number(raffle.ticketPrice);
                const pct       = Math.min(100, Math.round((raffle.soldTickets / raffle.maxTickets) * 100));
                const spotsLeft = raffle.maxTickets - raffle.soldTickets;

                return (
                  <div key={raffle.id}
                    className="group relative rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.005]"
                    style={{ background: '#111111', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}>
                    <div className="flex flex-col md:flex-row">
                      {/* Image */}
                      <div className="relative md:w-72 lg:w-80 aspect-[16/9] md:aspect-auto flex-shrink-0">
                        <Image src={img} alt={raffle.title} fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500" unoptimized />
                        <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, transparent, rgba(17,17,17,0.7))' }} />
                        <div className="absolute top-3 left-3">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                            style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399' }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> LIVE
                          </span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 p-6 flex flex-col justify-between gap-4">
                        <div>
                          <h3 className="text-white font-black text-xl mb-1">{raffle.title}</h3>
                          <p className="text-white/40 text-sm mb-5 line-clamp-2">{raffle.description}</p>

                          {/* Progress */}
                          <div className="mb-4">
                            <div className="flex justify-between text-xs mb-2">
                              <span className="text-white/40">{raffle.soldTickets.toLocaleString()} slots taken</span>
                              <span className="font-semibold" style={{ color: spotsLeft < 20 ? '#FF006E' : '#34d399' }}>
                                {spotsLeft.toLocaleString()} left
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                              <div className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  background: pct > 80
                                    ? 'linear-gradient(90deg, #FB5607, #FF006E)'
                                    : 'linear-gradient(90deg, #FFBE0B, #FB5607)',
                                }} />
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-white/30">
                            <span>Draw closes:</span>
                            <Countdown target={raffle.drawDate} compact />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 pt-4"
                          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <div>
                            <p className="text-white/30 text-xs mb-0.5">Per slot</p>
                            <p className="text-white text-2xl font-black">₱{price.toLocaleString('en-PH')}</p>
                          </div>
                          <Link href={`/raffles/${raffle.id}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white text-sm transition-all hover:scale-[1.03] active:scale-[0.98]"
                            style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', boxShadow: '0 4px 16px rgba(251,86,7,0.3)' }}>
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

      {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
      <section className="py-16 relative overflow-hidden" style={{ background: '#0f0f0f' }}>
        {/* Subtle grid */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

        <div className="relative container-bys">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.25em] mb-3" style={{ color: '#8338EC' }}>Simple Process</p>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-3">How It Works</h2>
            <p className="text-white/40 max-w-md mx-auto">Four steps from slot purchase to driving your dream car home.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { n: '01', title: 'Choose a Raffle',     desc: 'Browse active raffles and pick the prize vehicle you want to win.',                                                icon: '🎯', color: '#FFBE0B' },
              { n: '02', title: 'Pick Your Slot',      desc: 'Select an available slot number from the grid — yours instantly.',                                                icon: '🎟️', color: '#FB5607' },
              { n: '03', title: 'Watch the Live Draw', desc: 'Draw day is streamed live on Facebook & YouTube. Every slot is entered.',                                         icon: '📺', color: '#FF006E' },
              { n: '04', title: 'Collect Your Prize',  desc: 'Win and we arrange full delivery of your vehicle to your door, anywhere in the Philippines.',                     icon: '🏆', color: '#8338EC' },
            ].map(({ n, title, desc, icon, color }, idx) => (
              <div key={n} className="relative group">
                {/* Connector */}
                {idx < 3 && (
                  <div className="hidden lg:flex absolute top-8 -right-2 z-10 items-center justify-center w-4 h-4">
                    <ArrowRight className="w-3 h-3 text-white/20" />
                  </div>
                )}
                <div className="relative rounded-2xl p-6 h-full flex flex-col gap-4 transition-all duration-300 group-hover:-translate-y-1"
                  style={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.06)' }}>
                  {/* Step number watermark */}
                  <div className="absolute top-4 right-4 font-black text-5xl leading-none select-none opacity-[0.06] text-white">{n}</div>

                  {/* Icon circle */}
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                    style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
                    {icon}
                  </div>

                  {/* Step label */}
                  <div className="w-8 h-0.5 rounded-full" style={{ background: color }} />

                  <h3 className="text-white font-black text-base leading-tight">{title}</h3>
                  <p className="text-white/40 text-sm leading-relaxed flex-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link href="/trust"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold border transition-all hover:border-white/20 hover:text-white"
              style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }}>
              <Play className="w-4 h-4" /> Learn more about our draw process
            </Link>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <section className="py-16" style={{ background: '#0a0a0a' }}>
        <div className="container-bys">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.25em] mb-3" style={{ color: '#FF006E' }}>Real Winners</p>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-2">Every Raffle Has a Winner</h2>
            <p className="text-white/40">Here are some of theirs.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TESTIMONIALS.map((t, i) => {
              const accentColors = ['#FFBE0B', '#FB5607', '#FF006E', '#8338EC'];
              const accent = accentColors[i % accentColors.length];
              return (
                <div key={t.id}
                  className="rounded-2xl p-5 flex flex-col gap-4 transition-all duration-300 hover:-translate-y-1"
                  style={{ background: '#111111', border: '1px solid rgba(255,255,255,0.06)' }}>
                  {/* Top accent line */}
                  <div className="h-0.5 w-8 rounded-full" style={{ background: accent }} />

                  {/* Stars */}
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, si) => (
                      <Star key={si} className="w-3.5 h-3.5" style={{ fill: accent, color: accent }} />
                    ))}
                  </div>

                  <p className="text-white/60 text-sm leading-relaxed flex-1">&ldquo;{t.text}&rdquo;</p>

                  <div className="flex items-center gap-3 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover" style={{ outline: `2px solid ${accent}`, outlineOffset: '1px' }} />
                    <div>
                      <p className="text-white font-semibold text-sm">{t.name}</p>
                      <p className="text-xs font-medium" style={{ color: accent }}>{t.vehicle}</p>
                      <p className="text-white/30 text-xs">{t.location}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TRUST STRIP ───────────────────────────────────────────────────── */}
      <section className="py-16 border-y" style={{ background: '#0f0f0f', borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="container-bys">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                icon: Trophy,
                color: '#FFBE0B',
                title: '100% Winner Guarantee',
                desc: 'Every raffle has a winner — guaranteed. If cancelled, every slot holder receives a full refund within 5 business days.',
              },
              {
                icon: CheckCircle2,
                color: '#8338EC',
                title: 'Live & Verifiable Draws',
                desc: 'Every draw is streamed live on Facebook & YouTube. SHA-256 hash published before every draw for independent verification.',
              },
            ].map(({ icon: Icon, color, title, desc }) => (
              <div key={title}
                className="flex gap-4 p-6 rounded-2xl border"
                style={{ background: '#1a1a1a', borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
                  <Icon className="w-6 h-6" style={{ color }} />
                </div>
                <div>
                  <h3 className="text-white font-bold mb-1.5">{title}</h3>
                  <p className="text-white/40 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ────────────────────────────────────────────────────── */}
      <section className="py-20 relative overflow-hidden" style={{ background: '#0a0a0a' }}>
        {/* Glow orbs */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(131,56,236,0.12) 0%, rgba(251,86,7,0.06) 50%, transparent 70%)' }} />

        <div className="relative container-bys text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] mb-4" style={{ color: '#FFBE0B' }}>Ready to Win?</p>
          <h2 className="text-4xl md:text-6xl font-black text-white mb-5 leading-tight">
            One Slot.{' '}
            <span style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607, #FF006E)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              One Winner.
            </span>
          </h2>
          <p className="text-white/40 text-lg mb-8 max-w-lg mx-auto">
            Your dream car is waiting. Pick a slot today and be the next winner.
          </p>

          <div className="flex flex-wrap gap-4 justify-center mb-12">
            <Link href="/raffles"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white text-lg transition-all hover:scale-[1.03] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)', boxShadow: '0 8px 40px rgba(251,86,7,0.4)' }}>
              <TicketIcon size={20} /> Pick a Slot
            </Link>
            <Link href="/trust"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white/70 text-lg border border-white/10 hover:border-white/20 hover:text-white transition-all"
              style={{ background: 'rgba(255,255,255,0.04)' }}>
              <Shield className="w-5 h-5" /> Why BYS?
            </Link>
          </div>

          {/* Mini trust row */}
          <div className="flex flex-wrap justify-center gap-6 text-sm text-white/25">
            {['No hidden fees', 'Live verified draws', 'Nationwide delivery', 'DTI Registered'].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: '#FFBE0B' }} /> {item}
              </span>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
