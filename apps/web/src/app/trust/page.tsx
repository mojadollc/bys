import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Shield, CheckCircle2, FileText, Lock, Eye, Award,
  Banknote, PhoneCall, RefreshCw, Users, Zap, HeartHandshake, Quote,
} from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/Section';
import ScrollReveal from '@/components/ui/ScrollReveal';

export const metadata: Metadata = {
  title: 'Trust & Transparency — Legit Online Raffle Philippines | MyLuckyWheels',
  description: 'MyLuckyWheels is a DTI-registered, licensed, and 100% transparent online raffle platform in the Philippines. SHA-256 verified draws, live-streamed on Facebook & YouTube. Your money is safe.',
  keywords: [
    'legit online raffle Philippines',
    'DTI registered raffle Philippines',
    'transparent raffle Philippines',
    'licensed raffle Philippines',
    'safe online raffle Philippines',
    'SHA-256 raffle draw verification',
    'live draw raffle Philippines',
    'trusted raffle platform Philippines',
    'MyLuckyWheels trust',
    'online raffle legit 2025',
  ],
  alternates: { canonical: 'https://myluckywheels.com/trust' },
  openGraph: {
    title: 'Trust & Transparency — Legit Online Raffle Philippines | MyLuckyWheels',
    description: 'DTI-registered, SHA-256 verified, live-streamed draws. See exactly how MyLuckyWheels protects your money and guarantees every raffle has a winner.',
    url: 'https://myluckywheels.com/trust',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Trust Center' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Legit Online Raffle Philippines — MyLuckyWheels Trust Center',
    description: 'DTI-registered. SHA-256 verified draws. Live-streamed. 100% winner guarantee. See why thousands of Filipinos trust MyLuckyWheels.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

async function getWinnerStories() {
  try {
    const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
    const res = await fetch(`${base}/winner-stories`, { cache: 'no-store' });
    if (!res.ok) return [];
    return res.json() as Promise<{ id: string; winnerName: string; carName: string; imageUrl: string; quote: string; raffleTitle: string; drawnAt: string }[]>;
  } catch { return []; }
}

const TRUST_PILLARS = [
  {
    icon: Eye,
    title: 'Live & Transparent Draws',
    desc: 'Every draw is conducted live on Facebook and YouTube. The full ticket list, draw method, and winner details are published publicly after every draw — no exceptions.',
    points: [
      'Live-streamed on Facebook & YouTube',
      'Independent witness present at every draw',
      'Full ticket list published before draw',
      'Winner announced publicly within 1 hour',
      'Draw recording archived permanently',
    ],
  },
  {
    icon: Award,
    title: 'Certified Fair Draw',
    desc: 'Our draw uses a verifiable random selection process. Every ticket pool is hashed with SHA-256 before the draw — you can independently verify the result matches the pre-draw snapshot.',
    points: [
      'SHA-256 cryptographic ticket pool hash',
      'Pre-draw snapshot published publicly',
      'Independently verifiable result',
      'No MyLuckyWheels staff or family participation',
      'Draw mechanic documented & signed',
    ],
  },
  {
    icon: Lock,
    title: 'Data & Payment Security',
    desc: 'Your personal data is encrypted at rest and in transit. Payments are processed via a BSP-licensed payment gateway. We comply with the Philippine Data Privacy Act of 2012.',
    points: [
      'TLS 1.3 encryption in transit',
      'AES-256 encryption at rest',
      'BSP-licensed payment gateway',
      'No card data stored on MyLuckyWheels servers',
      'Data Privacy Act of 2012 compliant',
    ],
  },
  {
    icon: Banknote,
    title: 'Financial Integrity',
    desc: 'Prize vehicles are purchased and held before any raffle goes live. Slot revenue is kept in a dedicated account. You can request proof of vehicle ownership at any time.',
    points: [
      'Vehicle purchased before raffle opens',
      'Vehicle registration verified pre-launch',
      'Segregated slot revenue account',
      'Annual financial audit',
      'Proof of ownership available on request',
    ],
  },
  {
    icon: HeartHandshake,
    title: 'Winner Guarantee',
    desc: 'Every raffle has a winner — guaranteed. If a raffle is cancelled for any reason, every slot holder receives a full refund within 5 business days. We have never failed to deliver a prize.',
    points: [
      '100% winner guarantee per raffle',
      'Full refund if raffle is cancelled',
      'Prize vehicle delivered within 30 days',
      'Vehicle transfer handled by MyLuckyWheels',
      'First-year insurance included',
    ],
  },
];

const HOW_DRAW_WORKS = [
  { step: '01', title: 'Raffle Opens', desc: 'Vehicle is purchased and held. Raffle goes live with a fixed number of slots at a fixed price.' },
  { step: '02', title: 'Tickets Sold', desc: 'Customers reserve and pay for slots. Each slot = one unique ticket number. Slots are locked in real-time.' },
  { step: '03', title: 'Pre-Draw Snapshot', desc: 'Before the draw, we publish a SHA-256 hash of the full ticket pool. This proves the list cannot be changed after publication.' },
  { step: '04', title: 'Live Draw', desc: 'Draw is conducted live on Facebook & YouTube with an independent witness. One ticket is selected at random from the verified pool.' },
  { step: '05', title: 'Winner Announced', desc: 'One ticket is selected at random. The winner is contacted by the admin within 24 hours.' },
];

const PAYMENT_METHODS = [
  { name: 'GCash', fee: '2.5%', fixed: '₱0', note: 'Most popular' },
  { name: 'Maya (PayMaya)', fee: '2.5%', fixed: '₱0', note: '' },
  { name: 'Visa / Mastercard', fee: '3.4%', fixed: '₱15', note: '' },
  { name: 'Bank Transfer (BDO/BPI)', fee: '0%', fixed: '₱0', note: 'Manual, 1–2 days' },
];

export default async function TrustPage() {
  const winnerStories = await getWinnerStories();
  return (
    <>
      <ScrollReveal />

      {/* Hero */}
      <div className="bg-hero-gradient pt-[var(--nav-height)] relative overflow-hidden">
        {/* Animated background orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-brand-500/10 blur-3xl animate-float-y pointer-events-none" style={{ animationDelay: '0s' }} />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-bys-purple/10 blur-3xl animate-float-y pointer-events-none" style={{ animationDelay: '1.8s' }} />

        <div className="container-bys py-8 relative">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-4 animate-reveal-right delay-0">
              <Shield className="w-6 h-6 text-brand-500" />
              <span className="text-brand-500 font-semibold text-sm uppercase tracking-widest">Trust Center</span>
            </div>
            <h1 className="text-5xl font-black text-white mb-4 animate-blur-in delay-100">
              Why You Can <span className="gradient-text">Trust MyLuckyWheels</span>
            </h1>
            <p className="text-white/70 text-xl leading-relaxed animate-reveal-up delay-200">
              We built MyLuckyWheels on a foundation of transparency, fairness, and accountability. Here's exactly how we protect you and your money.
            </p>
          </div>
        </div>
      </div>

      {/* Quick trust stats */}
      <div className="bg-dark-800 border-y border-dark-500">
        <div className="container-bys py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: '🏆', value: '100%', label: 'Winner rate — every raffle', delay: 0 },
              { icon: '🔴', value: 'Live', label: 'Every draw streamed publicly', delay: 100 },
              { icon: '🔒', value: 'BSP', label: 'Licensed payment gateway', delay: 200 },
              { icon: '📋', value: 'SHA-256', label: 'Verifiable draw hash', delay: 300 },
            ].map(({ icon, value, label, delay }) => (
              <div
                key={label}
                className="text-center reveal"
                style={{ transitionDelay: `${delay}ms` }}
              >
                <div className="text-3xl mb-2">{icon}</div>
                <div className="text-3xl font-black text-white mb-1">{value}</div>
                <div className="text-white/50 text-sm">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Six pillars */}
      <Section>
        <SectionHeader
          eyebrow="Our Commitments"
          title="Six Pillars of Trust"
          subtitle="Every aspect of MyLuckyWheels is designed to give you complete confidence."
          centered
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TRUST_PILLARS.map(({ icon: Icon, title, desc, points }, i) => (
            <div
              key={title}
              className="shimmer-card reveal bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl p-6 hover:border-brand-500/30 hover:shadow-brand transition-all duration-500"
              style={{ transitionDelay: `${(i % 3) * 100}ms` }}
            >
              <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110">
                <Icon className="w-6 h-6 text-brand-500" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
              <p className="text-white/60 text-sm leading-relaxed mb-4">{desc}</p>
              <ul className="space-y-1.5">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-xs text-white/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 mt-0.5 flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* Winner Stories */}
      {winnerStories.length > 0 && (
        <Section dark>
          <SectionHeader
            eyebrow="Every Raffle Has a Winner"
            title="Here are some of theirs."
            subtitle="Real people. Real draws. Real cars handed over."
            centered
            dark
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {winnerStories.map((s, i) => {
              const initials = s.winnerName.trim().split(/\s+/).map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
              const drawDate = new Date(s.drawnAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
              const GRAD = ['#FFBE0B,#FB5607','#FB5607,#FF006E','#8338EC,#3A86FF','#FF006E,#FFBE0B'];
              return (
                <div
                  key={s.id}
                  className="shimmer-card reveal-scale bg-[#141414] border border-[#2a2a2a] rounded-2xl overflow-hidden flex flex-col hover:border-brand-500/40 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(255,190,11,0.08)] transition-all duration-500"
                  style={{ transitionDelay: `${(i % 3) * 120}ms` }}
                >
                  {/* Photo or gradient avatar header */}
                  <div className="relative h-52 flex-shrink-0 overflow-hidden">
                    {s.imageUrl ? (
                      <img src={s.imageUrl} alt={s.winnerName} className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${GRAD[i % 4]})` }}>
                        <span className="text-white font-black text-5xl opacity-80">{initials}</span>
                      </div>
                    )}
                    {/* Verified badge */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm text-emerald-400 text-xs font-bold px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> Verified Winner
                    </div>
                    {/* Car name overlay */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent px-4 py-3">
                      <p className="text-white font-black text-base leading-tight">{s.carName}</p>
                      <p className="text-white/50 text-xs mt-0.5">{s.raffleTitle}</p>
                    </div>
                  </div>

                  {/* Quote + identity */}
                  <div className="p-5 flex flex-col flex-1 gap-4">
                    {/* Quote */}
                    <div className="relative">
                      <Quote className="w-4 h-4 text-brand-500 mb-2 opacity-70" />
                      <p className="text-white/75 text-sm leading-relaxed italic">&ldquo;{s.quote}&rdquo;</p>
                    </div>

                    {/* Winner identity row */}
                    <div className="mt-auto pt-4 border-t border-white/10 flex items-center gap-3">
                      {/* Avatar */}
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-black text-xs flex-shrink-0 ring-2 ring-brand-500/30"
                        style={{ background: `linear-gradient(135deg, ${GRAD[i % 4]})` }}
                      >
                        {initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm truncate">{s.winnerName}</p>
                        <p className="text-white/40 text-xs">{drawDate}</p>
                      </div>
                      {/* Trophy icon */}
                      <Award className="w-5 h-5 text-brand-500 flex-shrink-0 opacity-70" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {/* How the draw works */}
      <Section dark>
        <SectionHeader
          eyebrow="The Draw Process"
          title="How Every Draw Works"
          subtitle="Step-by-step — from raffle open to prize delivery."
          centered
          dark
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {HOW_DRAW_WORKS.map(({ step, title, desc }, i) => (
            <div
              key={step}
              className="reveal bg-dark-700 border border-dark-500 rounded-2xl p-5 hover:border-brand-500/30 transition-all duration-300"
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <div className="text-brand-500 font-black text-3xl mb-3 font-mono">{step}</div>
              <h4 className="text-white font-bold mb-2">{title}</h4>
              <p className="text-dark-100 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Payment methods & fees */}
      <Section>
        <SectionHeader
          eyebrow="Payments"
          title="Transparent Payment Fees"
          subtitle="We pass through payment gateway fees at cost — no markup. You always see the exact total before paying."
          centered
        />
        <div className="max-w-xl mx-auto reveal">
          <div className="bg-[#1a1a1a] border border-[#2d2d2d] rounded-2xl overflow-hidden">
            <div className="grid grid-cols-4 text-xs font-semibold text-white/50 uppercase tracking-wider px-5 py-3 border-b border-white/10 bg-white/5">
              <span>Method</span>
              <span className="text-center">Fee %</span>
              <span className="text-center">Fixed</span>
              <span className="text-right">Note</span>
            </div>
            {PAYMENT_METHODS.map(({ name, fee, fixed, note }, i) => (
              <div
                key={name}
                className="grid grid-cols-4 items-center px-5 py-3.5 border-b border-white/10 last:border-0 text-sm hover:bg-white/5 transition-colors duration-200"
              >
                <span className="text-white font-medium">{name}</span>
                <span className="text-center text-white/70">{fee}</span>
                <span className="text-center text-white/70">{fixed}</span>
                <span className="text-right text-xs text-bys-yellow">{note}</span>
              </div>
            ))}
          </div>
          <p className="text-white/40 text-xs text-center mt-3">
            Fees are charged by our BSP-licensed payment gateway. MyLuckyWheels does not earn from payment fees.
          </p>
        </div>
      </Section>

      {/* Verify a draw */}
      <Section dark>
        <div className="max-w-2xl mx-auto text-center reveal">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-6">
            <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">Verify Any Draw Yourself</h2>
          <p className="text-slate-300 mb-8 leading-relaxed">
            Before every draw, we publish a SHA-256 hash of the complete ticket pool. After the draw, you can independently verify that the winning ticket was in the pre-draw pool and that the pool was not altered.
          </p>
          <div className="bg-slate-700 border border-slate-600 rounded-2xl p-6 text-left space-y-4 mb-6">
            {[
              ['Step 1', 'Find the pre-draw snapshot hash published on the raffle page before the draw.'],
              ['Step 2', 'After the draw, download the full ticket list from the Arena results page.'],
              ['Step 3', 'Hash the ticket list yourself using any SHA-256 tool and compare to the published hash.'],
              ['Step 4', 'Confirm the winning ticket number appears in the verified list.'],
            ].map(([label, text]) => (
              <div key={label} className="flex gap-4">
                <span className="text-brand-500 font-black text-sm w-14 flex-shrink-0">{label}</span>
                <span className="text-slate-200 text-sm">{text}</span>
              </div>
            ))}
          </div>
          <Link href="/arena" className="btn-primary inline-flex items-center gap-2">
            <Eye className="w-4 h-4" /> View Draw Results
          </Link>
        </div>
      </Section>

      {/* Contact compliance */}
      <Section>
        <div className="max-w-2xl mx-auto text-center reveal">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-6">
            <PhoneCall className="w-8 h-8 text-brand-500" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">Questions or Concerns?</h2>
          <p className="text-white/60 mb-8">
            Our compliance team is available to answer any questions about our licensing, draw process, or data practices.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              { icon: PhoneCall, label: 'Phone / Viber', value: '+63 917 000 0000', delay: 0 },
              { icon: FileText,  label: 'Email',         value: 'compliance@myluckywheels.com', delay: 100 },
              { icon: Users,     label: 'Facebook',      value: 'fb.com/MyLuckyWheels', delay: 200 },
            ].map(({ icon: Icon, label, value, delay }) => (
              <div
                key={label}
                className="reveal bg-white/5 border border-white/10 rounded-2xl p-4 text-center hover:bg-white/10 hover:border-white/20 transition-all duration-300"
                style={{ transitionDelay: `${delay}ms` }}
              >
                <Icon className="w-5 h-5 text-brand-500 mx-auto mb-2" />
                <p className="text-white/50 text-xs mb-1">{label}</p>
                <p className="text-white text-sm font-medium">{value}</p>
              </div>
            ))}
          </div>
          <Link href="/contact" className="btn-secondary inline-flex items-center gap-2">
            <Zap className="w-4 h-4" /> Contact Us
          </Link>
        </div>
      </Section>
    </>
  );
}
