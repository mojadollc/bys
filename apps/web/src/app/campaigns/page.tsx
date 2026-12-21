import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Badge, badgeVariantForStatus } from '@/components/ui/Badge';
import { Countdown } from '@/components/ui/Countdown';
import { api } from '@/lib/api';
import type { ApiCampaign } from '@/lib/types/api';

export const metadata: Metadata = {
  title: 'Campaigns — Promos & Special Raffles Philippines | MyLuckyWheels',
  description: 'Join exclusive raffle campaigns and promos at MyLuckyWheels Philippines. Special draws, discounts, and limited-slot offers. DTI-registered & 100% legit online raffle.',
  keywords: [
    'raffle promo Philippines',
    'online raffle campaign Philippines',
    'special raffle Philippines 2025',
    'raffle discount Philippines',
    'MyLuckyWheels campaigns',
    'limited slot raffle Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/campaigns' },
  openGraph: {
    title: 'Campaigns — Promos & Special Raffles Philippines | MyLuckyWheels',
    description: 'Exclusive raffle campaigns with special pricing and limited slots. Join now at myluckywheels.com.',
    url: 'https://myluckywheels.com/campaigns',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Campaigns' }],
    type: 'website',
    locale: 'en_PH',
  },
};
export const dynamic = 'force-dynamic';

async function getCampaigns(): Promise<ApiCampaign[]> {
  try { return await api.get<ApiCampaign[]>('/campaigns'); }
  catch { return []; }
}

export default async function CampaignsPage() {
  const campaigns = await getCampaigns();
  const active = campaigns.filter((c) => c.status === 'ACTIVE');
  const upcoming = campaigns.filter((c) => c.status !== 'ACTIVE' && c.status !== 'ENDED');

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Campaigns"
            title={<>Extraordinary Prizes. <span className="gradient-text">Extraordinary Odds.</span></>}
            subtitle="Each MyLuckyWheels campaign is a curated collection of raffles around a theme. Enter one or enter them all."
            dark
          />
        </div>
      </div>

      {campaigns.length === 0 && (
        <Section>
          <div className="text-center py-20">
            <p className="text-dark-200 text-lg">No campaigns available right now.</p>
            <p className="text-dark-300 text-sm mt-2">Check back soon — new campaigns launch regularly.</p>
          </div>
        </Section>
      )}

      {active.length > 0 && (
        <Section>
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-slow" /> Live Campaigns
          </h2>
          <div className="space-y-8">
            {active.map((c) => (
              <div key={c.id} className="card overflow-hidden grid grid-cols-1 lg:grid-cols-2">
                <div className="relative aspect-[16/9] lg:aspect-auto min-h-[280px]">
                  {c.imageUrl ? (
                    <Image src={c.imageUrl} alt={c.title} fill className="object-cover" unoptimized />
                  ) : (
                    <div className="absolute inset-0 bg-slate-200" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-dark-900/80 to-transparent lg:hidden" />
                  {c.badge && (
                    <div className="absolute top-4 left-4">
                      <Badge label={c.badge} variant={badgeVariantForStatus(c.badge)} />
                    </div>
                  )}
                </div>
                <div className="p-8 flex flex-col justify-center">
                  <p className="text-brand-500 font-semibold text-sm uppercase tracking-widest mb-2">{c.subtitle}</p>
                  <h3 className="text-slate-900 font-black text-3xl mb-4">{c.title}</h3>
                  <p className="text-slate-600 leading-relaxed mb-6">{c.description}</p>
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

      {upcoming.length > 0 && (
        <Section dark>
          <h2 className="text-xl font-bold text-white mb-6">Upcoming Campaigns</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcoming.map((c) => (
              <div key={c.id} className="bg-slate-700 border border-slate-600 rounded-2xl overflow-hidden group">
                <div className="relative aspect-[16/9] overflow-hidden">
                  {c.imageUrl ? (
                    <Image src={c.imageUrl} alt={c.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" unoptimized />
                  ) : (
                    <div className="absolute inset-0 bg-slate-600" />
                  )}
                  <div className="absolute inset-0 bg-card-gradient" />
                  {c.badge && (
                    <div className="absolute top-3 left-3">
                      <Badge label={c.badge} variant={badgeVariantForStatus(c.badge)} />
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <p className="text-brand-500 text-xs font-semibold uppercase tracking-widest mb-1">{c.subtitle}</p>
                  <h3 className="text-white font-bold text-xl mb-2">{c.title}</h3>
                  <p className="text-slate-300 text-sm leading-relaxed mb-4">{c.description}</p>
                  <Link href={c.ctaHref} className="btn-secondary text-sm">{c.ctaLabel}</Link>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
