import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Clock, Calendar, ArrowRight } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Badge } from '@/components/ui/Badge';
import { EVENTS } from '@/lib/data/content';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Events' };

const CATEGORY_COLORS: Record<string, 'orange' | 'green' | 'blue' | 'purple'> = {
  Showcase: 'orange', Draw: 'green', VIP: 'purple', Community: 'blue',
};

export default function EventsPage() {
  const featured = EVENTS.filter((e) => e.isFeatured);
  const regular = EVENTS.filter((e) => !e.isFeatured);

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <SectionHeader
            eyebrow="Events"
            title={<>Meet BYS. <span className="gradient-text">In Person.</span></>}
            subtitle="Showcases, live draws, VIP track days, and community meetups. Join us around the world."
          />
        </div>
      </div>

      {/* Featured events */}
      <Section>
        <h2 className="text-xl font-bold text-white mb-6">Featured Events</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
          {featured.map((e) => (
            <div key={e.id} className="card overflow-hidden group">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image src={e.image} alt={e.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" unoptimized />
                <div className="absolute inset-0 bg-card-gradient" />
                <div className="absolute top-3 left-3">
                  <Badge label={e.category} variant={CATEGORY_COLORS[e.category] ?? 'orange'} />
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-white font-bold text-xl mb-3">{e.title}</h3>
                <p className="text-dark-100 text-sm leading-relaxed mb-4">{e.description}</p>
                <div className="space-y-2 mb-5 text-sm text-dark-100">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-brand-500" />{formatDate(e.date)} · {e.time}</div>
                  <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-brand-500" />{e.location}</div>
                  <div className="flex items-start gap-2"><Clock className="w-4 h-4 text-brand-500 mt-0.5 flex-shrink-0" />{e.address}</div>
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

        {/* Regular events */}
        <h2 className="text-xl font-bold text-white mb-6">All Upcoming Events</h2>
        <div className="space-y-4">
          {regular.map((e) => (
            <div key={e.id} className="card p-5 flex flex-col sm:flex-row gap-5">
              <div className="relative w-full sm:w-40 aspect-[16/9] sm:aspect-square rounded-xl overflow-hidden bg-dark-700 flex-shrink-0">
                <Image src={e.image} alt={e.title} fill className="object-cover" unoptimized />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge label={e.category} variant={CATEGORY_COLORS[e.category] ?? 'orange'} />
                </div>
                <h3 className="text-white font-bold text-lg mb-1">{e.title}</h3>
                <p className="text-dark-100 text-sm mb-3">{e.description}</p>
                <div className="flex flex-wrap gap-4 text-xs text-dark-200">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(e.date)}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{e.time}</span>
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
      </Section>
    </>
  );
}
