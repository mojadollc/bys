import type { Metadata } from 'next';
import { Shield, CheckCircle2, FileText, Lock, Eye, Award } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import { TRUST_STATS } from '@/lib/data/content';

export const metadata: Metadata = { title: 'Trust Center' };

const TRUST_PILLARS = [
  {
    icon: Shield,
    title: 'Licensed & Regulated',
    desc: 'BYS operates under a valid commercial raffle licence issued by UAE authorities. Licence No. BYS-2024-UAE-001. All raffles comply fully with local and international regulations.',
    points: ['UAE Commercial Raffle Licence', 'Annual regulatory audit', 'Full compliance with UAE Federal Law No. 4 of 2002'],
  },
  {
    icon: Eye,
    title: 'Transparent Draws',
    desc: 'Every draw is conducted live, streamed publicly, and independently verified. We publish the full ticket list, draw methodology, and winner details after every draw.',
    points: ['Live-streamed on YouTube & website', 'Independent third-party auditor', 'Full ticket list published pre-draw', 'Winner announced publicly within 1 hour'],
  },
  {
    icon: Award,
    title: 'Certified Fair',
    desc: 'Our random number generator is certified by eCOGRA — the same body that certifies online casinos. Every draw result is mathematically verifiable.',
    points: ['eCOGRA certified RNG', 'SHA-256 cryptographic seed', 'Publicly verifiable draw hash', 'No employee participation'],
  },
  {
    icon: Lock,
    title: 'Data Security',
    desc: 'Your personal data is encrypted at rest and in transit. We never sell your data to third parties. Full GDPR and UAE data protection compliance.',
    points: ['AES-256 encryption at rest', 'TLS 1.3 in transit', 'GDPR compliant', 'No third-party data sales', 'Right to erasure honoured'],
  },
  {
    icon: FileText,
    title: 'Financial Integrity',
    desc: 'All ticket revenue is held in a segregated client account. Prize vehicles are purchased and held before any raffle goes live. You can verify vehicle ownership on request.',
    points: ['Segregated client funds', 'Vehicles purchased pre-launch', 'Annual financial audit', 'Escrow-protected prize fund'],
  },
  {
    icon: CheckCircle2,
    title: 'Winner Guarantee',
    desc: 'Every raffle has a winner. If a raffle doesn\'t sell out, we either extend the draw or issue full refunds. We have never failed to deliver a prize in our history.',
    points: ['100% winner guarantee', 'Full refund if cancelled', 'Prize delivery within 30 days', 'International delivery included'],
  },
];

export default function TrustPage() {
  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-6 h-6 text-brand-500" />
              <span className="text-brand-500 font-semibold text-sm uppercase tracking-widest">Trust Center</span>
            </div>
            <h1 className="text-5xl font-black text-white mb-4">
              Why You Can <span className="gradient-text">Trust BYS</span>
            </h1>
            <p className="text-dark-100 text-xl leading-relaxed">
              We built BYS on a foundation of transparency, fairness, and accountability. Here's exactly how we protect you and your money.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-dark-800 border-y border-dark-500">
        <div className="container-bys py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {TRUST_STATS.map(({ label, value, icon }) => (
              <div key={label} className="text-center">
                <div className="text-3xl mb-2">{icon}</div>
                <div className="text-3xl font-black text-white mb-1">{value}</div>
                <div className="text-dark-200 text-sm">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trust pillars */}
      <Section>
        <SectionHeader
          eyebrow="Our Commitments"
          title="Six Pillars of Trust"
          subtitle="Every aspect of BYS is designed to give you complete confidence."
          centered
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TRUST_PILLARS.map(({ icon: Icon, title, desc, points }) => (
            <div key={title} className="card p-6">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-brand-500" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
              <p className="text-dark-100 text-sm leading-relaxed mb-4">{desc}</p>
              <ul className="space-y-1.5">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-xs text-dark-100">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 mt-0.5 flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* Licence panel */}
      <Section dark>
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-6">
            <FileText className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">Our Licence</h2>
          <div className="card p-6 text-left space-y-3 mb-6">
            {[
              ['Licence Number', 'BYS-2024-UAE-001'],
              ['Issuing Authority', 'UAE Department of Economic Development'],
              ['Licence Type', 'Commercial Raffle & Prize Competition'],
              ['Valid Until', 'December 31, 2025'],
              ['Auditor', 'eCOGRA (eCommerce Online Gaming Regulation and Assurance)'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between text-sm border-b border-dark-500 pb-3 last:border-0 last:pb-0">
                <span className="text-dark-200">{label}</span>
                <span className="text-white font-medium">{value}</span>
              </div>
            ))}
          </div>
          <p className="text-dark-200 text-sm">
            Questions about our licensing or compliance? <a href="/contact" className="text-brand-400 hover:text-brand-300">Contact our compliance team</a>.
          </p>
        </div>
      </Section>
    </>
  );
}
