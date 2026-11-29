import Image from 'next/image';
import { Section, SectionHeader } from '@/components/ui/Section';
import { StarRating } from '@/components/ui/StarRating';
import { TESTIMONIALS } from '@/lib/data/content';
import { formatDate } from '@/lib/utils';

export function TestimonialsSection() {
  return (
    <Section dark>
      <SectionHeader
        eyebrow="Winner Stories"
        title={<>Real Winners. <span className="gradient-text">Real Cars.</span></>}
        subtitle="Don't take our word for it — hear from the people who've already driven home their dream car."
        centered
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {TESTIMONIALS.map((t) => (
          <div key={t.id} className="card p-6 flex flex-col gap-4">
            <StarRating rating={t.rating} />
            <p className="text-dark-100 text-sm leading-relaxed flex-1">"{t.text}"</p>
            {t.vehicle && (
              <p className="text-brand-400 text-xs font-semibold">🏆 Won: {t.vehicle}</p>
            )}
            <div className="flex items-center gap-3 pt-4 border-t border-dark-500">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-dark-600 flex-shrink-0">
                <Image src={t.avatar} alt={t.name} fill className="object-cover" unoptimized />
              </div>
              <div>
                <p className="text-white text-sm font-semibold">{t.name}</p>
                <p className="text-dark-200 text-xs">{t.location} · {formatDate(t.date)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
