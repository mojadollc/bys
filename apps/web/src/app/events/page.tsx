import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Clock, Calendar, ArrowRight } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Events — Raffle Draw Schedule Philippines | MyLuckyWheels',
  description: 'View upcoming and past raffle draw events at MyLuckyWheels Philippines. Live-streamed draws on Facebook & YouTube. DTI-registered, transparent, and 100% legit.',
  keywords: [
    'raffle draw schedule Philippines',
    'online raffle events Philippines',
    'live raffle draw Philippines',
    'raffle draw date Philippines',
    'MyLuckyWheels events',
    'upcoming raffle Philippines 2025',
  ],
  alternates: { canonical: 'https://myluckywheels.com/events' },
  openGraph: {
    title: 'Events — Raffle Draw Schedule Philippines | MyLuckyWheels',
    description: 'Upcoming and past raffle draw events. Watch live on Facebook & YouTube. Join the draw at myluckywheels.com.',
    url: 'https://myluckywheels.com/events',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Events' }],
    type: 'website',
    locale: 'en_PH',
  },
};
export const dynamic = 'force-dynamic';

type EventCategory = 'SHOWCASE' | 'DRAW' | 'VIP' | 'COMMUNITY' | 'OTHER';

interface SiteEvent {
  id: string; title: string; description: string;
  category: EventCategory; status: string; isFeatured: boolean;
  imageUrl: string; location: string; address: string;
  date: string; time: string; registrationUrl: string;
}

const CATEGORY_VARIANT: Record<EventCategory, 'orange' | 'green' | 'blue' | 'purple' | 'gray'> = {
  SHOWCASE: 'orange', DRAW: 'green', VIP: 'purple', COMMUNITY: 'blue', OTHER: 'gray',
};

async function getEvents(): Promise<SiteEvent[]> {
  try { return await api.get<SiteEvent[]>('/events'); }
  catch { return []; }
}

export default async function EventsPage() {
  const events   = await getEvents();
  const featured = events.filter((e) => e.isFeatured);
  const regular  = events.filter((e) => !e.isFeatured);

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Events"
            title={<>Meet MyLuckyWheels. <span className="gradient-text">In Person.</span></>}
            subtitle="Showcases, live draws, VIP track days, and community meetups."
            dark
          />
        </div>
      </div>

      <Section>
        {events.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-dark-200 text-lg mb-2">No upcoming events right now.</p>
            <p className="text-dark-300 text-sm">Check back soon — we host events every month.</p>
          </div>
        ) : (
          <>
            {featured.length > 0 && (
              <>
                <h2 className="text-xl font-bold text-slate-900 mb-6">Featured Events</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                  {featured.map((e) => (
                    <div key={e.id} className="card overflow-hidden group">
                      <div className="relative aspect-[16/9] overflow-hidden bg-slate-200">
                        {e.imageUrl ? (
                          <Image src={e.imageUrl} alt={e.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" unoptimized />
                        ) : (
                          <div className="absolute inset-0 bg-slate-200 flex items-center justify-center text-slate-400 text-sm">No image</div>
                        )}
                        <div className="absolute inset-0 bg-card-gradient" />
                        <div className="absolute top-3 left-3">
                          <Badge label={e.category} variant={CATEGORY_VARIANT[e.category] ?? 'orange'} />
                        </div>
                      </div>
                      <div className="p-6">
                        <h3 className="text-slate-900 font-bold text-xl mb-3">{e.title}</h3>
                        <p className="text-slate-600 text-sm leading-relaxed mb-4">{e.description}</p>
                        <div className="space-y-2 mb-5 text-sm text-slate-600">
                          <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-brand-500" />{formatDate(e.date)}{e.time && ` · ${e.time}`}</div>
                          <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-brand-500" />{e.location}</div>
                          {e.address && <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-brand-500" />{e.address}</div>}
                        </div>
                        {e.registrationUrl && (
                          <Link href={e.registrationUrl} className="btn-primary text-sm">
                            Register Now <ArrowRight className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {regular.length > 0 && (
              <>
                <h2 className="text-xl font-bold text-slate-900 mb-6">All Upcoming Events</h2>
                <div className="space-y-4">
                  {regular.map((e) => (
                    <div key={e.id} className="card p-5 flex flex-col sm:flex-row gap-5">
                      <div className="relative w-full sm:w-40 aspect-[16/9] sm:aspect-square rounded-xl overflow-hidden bg-slate-200 flex-shrink-0">
                        {e.imageUrl
                          ? <Image src={e.imageUrl} alt={e.title} fill className="object-cover" unoptimized />
                          : <div className="absolute inset-0 bg-slate-200" />
                        }
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge label={e.category} variant={CATEGORY_VARIANT[e.category] ?? 'orange'} />
                        </div>
                        <h3 className="text-slate-900 font-bold text-lg mb-1">{e.title}</h3>
                        <p className="text-slate-600 text-sm mb-3">{e.description}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(e.date)}</span>
                          {e.time && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{e.time}</span>}
                          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{e.location}</span>
                        </div>
                      </div>
                      {e.registrationUrl && (
                        <div className="flex items-center">
                          <Link href={e.registrationUrl} className="btn-secondary text-sm whitespace-nowrap">Register</Link>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Section>
    </>
  );
}
