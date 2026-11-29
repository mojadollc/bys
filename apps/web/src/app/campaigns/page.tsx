import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { Countdown } from '@/components/ui/Countdown';
import { CAMPAIGNS } from '@/lib/data/content';

export const metadata: Metadata = { title: 'Campaigns' };

export default function CampaignsPage() {
  const active = CAMPAIGNS.filter((c) => c.status === 'ACTIVE');
  const upcoming = CAMPAIGNS.filter((c) => c.status === 'UPCOMING');

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Campaigns"
            title={<>Extraordinary Prizes. <span className="gradient-text">Extraordinary Odds.</span></>}
            subtitle="Each BYS campaign is a curated collection of raffles around a theme. Enter one or enter them all."
          />
        </div>
      </div>

      {/* Active campaigns */}
      {active.length > 0 && (
        <Section>
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-slow" /> Live Campaigns
          </h2>
          <div className="space-y-8">
            {active.map((c) => (
              <div key={c.id} className="card overflow-hidden grid grid-cols-1 lg:grid-cols-2">
                <div className="relative aspect-[16/9] lg:aspect-auto min-h-[280px]">
                  <Image src={c.image} alt={c.title} fill className="object-cover" unoptimized />
                  <div className="absolute inset-0 bg-gradient-to-r from-dark-900/80 to-transparent lg:hidden" />
                  <div className="absolute top-4 left-4">
                    {c.badge && <Badge label={c.badge} variant={badgeVariantForStatus(c.badge)} />}
                  </div>
                </div>
                <div className="p-8 flex flex-col justify-center">
                  <p className="text-brand-500 font-semibold text-sm uppercase tracking-widest mb-2">{c.subtitle}</p>
                  <h3 className="text-3xl font-black text-white mb-4">{c.title}</h3>
                  <p className="text-dark-100 leading-relaxed mb-6">{c.description}</p>
                  {c.endsAt && (
                    <div className="mb-6">
                      <p className="text-dark-200 text-xs mb-2 flex items-center gap-1"><Clock className="w-3 h-3" /> Closes in</p>
                      <Countdown target={c.endsAt} />
                    </div>
                  )}
                  <Link href={c.ctaHref} className="btn-primary self-start">
                    {c.ctaLabel} <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Upcoming campaigns */}
      {upcoming.length > 0 && (
        <Section dark>
          <h2 className="text-xl font-bold text-white mb-6">Upcoming Campaigns</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcoming.map((c) => (
              <div key={c.id} className="card overflow-hidden group">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image src={c.image} alt={c.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" unoptimized />
                  <div className="absolute inset-0 bg-card-gradient" />
                  <div className="absolute top-3 left-3">
                    {c.badge && <Badge label={c.badge} variant={badgeVariantForStatus(c.badge)} />}
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-brand-500 text-xs font-semibold uppercase tracking-widest mb-1">{c.subtitle}</p>
                  <h3 className="text-white font-bold text-xl mb-2">{c.title}</h3>
                  <p className="text-dark-100 text-sm leading-relaxed mb-4">{c.description}</p>
                  <Link href={c.ctaHref} className="btn-secondary text-sm">
                    {c.ctaLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
