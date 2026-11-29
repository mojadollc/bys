import Link from 'next/link';
import { ArrowRight, Shield, Star, Trophy } from 'lucide-react';
import { Countdown } from '@/components/ui/Countdown';
import { CAMPAIGNS } from '@/lib/data/content';

const featured = CAMPAIGNS[0];
const drawDate = featured.endsAt ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-hero-gradient">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: `url(${featured.image})` }}
      />
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-dark-900 via-dark-900/80 to-transparent" />
      {/* Orange glow */}
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="container-bys relative z-10 pt-[var(--nav-height)]">
        <div className="max-w-2xl py-20">
          {/* Eyebrow */}
          <div className="flex items-center gap-2 mb-6">
            <span className="badge-green">🟢 Live Now</span>
            <span className="text-dark-100 text-sm">Grand Prize Raffle — 500 tickets only</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-6">
            Win Your{' '}
            <span className="gradient-text">Dream Car</span>
            <br />Today.
          </h1>

          <p className="text-dark-100 text-xl leading-relaxed mb-8 max-w-lg">
            {featured.subtitle}. Enter from just <span className="text-white font-semibold">$25</span> for a chance to drive home in a{' '}
            <span className="text-brand-400 font-semibold">Mercedes-Benz GLE 63 AMG</span> worth $124,500.
          </p>

          {/* Countdown */}
          <div className="mb-8">
            <p className="text-dark-200 text-xs uppercase tracking-widest mb-3">Draw closes in</p>
            <Countdown target={drawDate} />
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap gap-4 mb-12">
            <Link href="/raffles/seed-raffle-1" className="btn-primary text-base px-8 py-4">
              Enter Now — $25 <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/vehicles" className="btn-secondary text-base px-8 py-4">
              View All Prizes
            </Link>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap gap-6 text-sm text-dark-100">
            {[
              { icon: Shield, text: 'Licensed & Regulated' },
              { icon: Star,   text: '2,400+ Winners' },
              { icon: Trophy, text: '$48M+ Awarded' },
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
