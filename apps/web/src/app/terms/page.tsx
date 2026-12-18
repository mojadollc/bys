import type { Metadata } from 'next';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions — MyLuckyWheels Online Raffle Philippines',
  description: 'Read the Terms & Conditions for MyLuckyWheels — the Philippines\' #1 DTI-registered online car raffle platform. Covers eligibility, ticket purchases, draw process, prize claims, and refunds.',
  keywords: [
    'MyLuckyWheels terms and conditions',
    'online raffle terms Philippines',
    'raffle rules Philippines',
    'car raffle terms Philippines',
    'DTI raffle terms Philippines',
    'online raffle refund policy Philippines',
    'raffle ticket purchase rules Philippines',
    'MyLuckyWheels legal',
  ],
  alternates: { canonical: 'https://myluckywheels.com/terms' },
  openGraph: {
    title: 'Terms & Conditions — MyLuckyWheels Online Raffle Philippines',
    description: 'Official terms governing ticket purchases, draws, prize claims, and refunds at MyLuckyWheels — DTI-registered online car raffle Philippines.',
    url: 'https://myluckywheels.com/terms',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Terms & Conditions' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms & Conditions — MyLuckyWheels Philippines',
    description: 'Official raffle terms: eligibility, ticket rules, draw process, prize claims, and refund policy.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Terms & Conditions — MyLuckyWheels',
  url: 'https://myluckywheels.com/terms',
  description: 'Terms & Conditions for MyLuckyWheels online raffle platform Philippines.',
  publisher: {
    '@type': 'Organization',
    name: 'MyLuckyWheels',
    url: 'https://myluckywheels.com',
  },
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://myluckywheels.com' },
      { '@type': 'ListItem', position: 2, name: 'Terms & Conditions', item: 'https://myluckywheels.com/terms' },
    ],
  },
};

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using MyLuckyWheels ("the Platform"), you agree to be bound by these Terms & Conditions. If you do not agree, please do not use the Platform.',
  },
  {
    title: '2. Eligibility',
    body: 'You must be at least 18 years old and a resident of the Philippines to participate in any raffle. By registering, you confirm that you meet these requirements.',
  },
  {
    title: '3. Ticket Purchases',
    body: 'All ticket purchases are final. Once a slot is reserved and payment is confirmed, no refunds will be issued except in the event of a raffle cancellation. Each slot corresponds to one unique ticket number.',
  },
  {
    title: '4. Draw Process',
    body: 'Draws are conducted live and publicly streamed. A SHA-256 hash of the ticket pool is published before every draw. The winning ticket is selected at random from all paid tickets. Results are final and binding.',
  },
  {
    title: '5. Prize Claim',
    body: 'Winners must submit a valid government-issued ID and complete the claim process within 30 days of being notified. Failure to claim within this period may result in forfeiture of the prize.',
  },
  {
    title: '6. Cancellations & Refunds',
    body: 'If a raffle is cancelled by MyLuckyWheels for any reason, all slot holders will receive a full refund within 5 business days to their original payment method.',
  },
  {
    title: '7. Prohibited Conduct',
    body: 'You may not use automated tools, bots, or scripts to purchase tickets. Fraudulent activity, chargebacks without basis, or abuse of the platform will result in immediate account suspension and forfeiture of any tickets.',
  },
  {
    title: '8. Intellectual Property',
    body: 'All content on the Platform — including logos, graphics, and text — is the property of BYS / MyLuckyWheels. You may not reproduce or distribute any content without prior written permission.',
  },
  {
    title: '9. Limitation of Liability',
    body: 'MyLuckyWheels is not liable for any indirect, incidental, or consequential damages arising from your use of the Platform. Our total liability shall not exceed the amount you paid for the ticket(s) in question.',
  },
  {
    title: '10. Governing Law',
    body: 'These Terms are governed by the laws of the Republic of the Philippines. Any disputes shall be resolved in the courts of Metro Manila.',
  },
  {
    title: '11. Changes to Terms',
    body: 'We may update these Terms at any time. Continued use of the Platform after changes are posted constitutes your acceptance of the revised Terms.',
  },
  {
    title: '12. Contact',
    body: 'For questions about these Terms, email us at legal@myluckywheels.com.',
  },
];

export default function TermsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-8">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-6 h-6 text-brand-500" />
            <span className="text-brand-500 font-semibold text-sm uppercase tracking-widest">Legal</span>
          </div>
          <h1 className="text-5xl font-black text-white mb-4">
            Terms &amp; <span className="gradient-text">Conditions</span>
          </h1>
          <p className="text-white/60 text-lg max-w-xl">
            Last updated: June 2025. Please read these terms carefully before using MyLuckyWheels.
          </p>
        </div>
      </div>

      <div className="container-bys py-12">
        <div className="max-w-3xl space-y-8">
          {SECTIONS.map(({ title, body }) => (
            <div key={title}>
              <h2 className="text-slate-900 font-bold text-lg mb-2">{title}</h2>
              <p className="text-slate-600 text-sm leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
