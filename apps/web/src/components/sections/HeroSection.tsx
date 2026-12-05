import Link from 'next/link';
import { ArrowRight, Shield, Star, Trophy } from 'lucide-react';
import { Countdown } from '@/components/ui/Countdown';
import type { ApiCampaign } from '@/lib/types/api';
import type { Raffle } from '@bys/types';

interface HeroProps {
  campaign?: ApiCampaign | null;
  raffle?: Raffle | null;
}

export function HeroSection({ campaign, raffle }: HeroProps) {
  const drawDate = campaign?.endsAt ?? raffle?.drawDate ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const bgImage = campaign?.imageUrl;
  const title = raffle?.prizeDescription ?? campaign?.title ?? 'Your Dream Car';
  const raffleHref = raffle ? `/raffles/${raffle.id}` : '/raffles';
  const ticketPrice = raffle ? `₱${raffle.ticketPrice.toLocaleString('en-PH')}` : null;

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1a0030 0%, #0d0015 30%, #1a0800 60%, #0d0500 100%)' }}>

      {/* BYS palette orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full blur-[120px] opacity-30"
          style={{ background: '#8338EC' }} />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full blur-[100px] opacity-25"
          style={{ background: '#FB5607' }} />
        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full blur-[100px] opacity-20"
          style={{ background: '#FF006E' }} />
        <div className="absolute top-10 left-1/2 w-[300px] h-[300px] rounded-full blur-[80px] opacity-15"
          style={{ background: '#FFBE0B' }} />
        <div className="absolute bottom-1/4 right-1/4 w-[250px] h-[250px] rounded-full blur-[80px] opacity-15"
          style={{ background: '#3A86FF' }} />
      </div>

      {/* Optional campaign image overlay */}
      {bgImage && (
        <div className="absolute inset-0 bg-cover bg-center opacity-10"
          style={{ backgroundImage: `url(${bgImage})` }} />
      )}

      {/* Left-side dark fade so text stays readable */}
      <div className="absolute inset-0"
        style={{ background: 'linear-gradient(90deg, rgba(10,0,20,0.85) 0%, rgba(10,0,20,0.5) 55%, transparent 100%)' }} />

      <div className="container-bys relative z-10 pt-[var(--nav-height)]">
        <div className="max-w-2xl py-20">
          <div className="flex items-center gap-2 mb-6">
            <span className="badge-green">🟢 Live Now</span>
            {raffle && <span className="text-dark-100 text-sm">{raffle.maxTickets} tickets only</span>}
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-6">
            Win Your{' '}
            <span className="gradient-text">Dream Car</span>
            <br />Today.
          </h1>

          <p className="text-dark-100 text-xl leading-relaxed mb-8 max-w-lg">
            {ticketPrice
              ? <>Enter from just <span className="text-white font-semibold">{ticketPrice}</span> for a chance to win a <span className="text-brand-400 font-semibold">{title}</span>.</>
              : <>Enter for a chance to win extraordinary prizes. New raffles every month.</>
            }
          </p>

          <div className="mb-8">
            <p className="text-dark-200 text-xs uppercase tracking-widest mb-3">Draw closes in</p>
            <Countdown target={drawDate} />
          </div>

          <div className="flex flex-wrap gap-4 mb-12">
            <Link href={raffleHref} className="btn-primary text-base px-8 py-4">
              {ticketPrice ? `Enter Now — ${ticketPrice}` : 'Browse Raffles'} <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/vehicles" className="btn-secondary text-base px-8 py-4">
              View All Prizes
            </Link>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-dark-100">
            {[
              { icon: Shield, text: 'Licensed & Regulated' },
              { icon: Star,   text: 'Verified Winners' },
              { icon: Trophy, text: 'Live Draws' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-brand-500" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
