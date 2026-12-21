import type { Metadata } from 'next';
import { Lock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — MyLuckyWheels Online Raffle Philippines',
  description: 'MyLuckyWheels Privacy Policy — how we collect, use, and protect your personal data under the Philippine Data Privacy Act of 2012 (RA 10173). BSP-licensed payments, TLS 1.3 encryption.',
  keywords: [
    'MyLuckyWheels privacy policy',
    'online raffle privacy Philippines',
    'data privacy raffle Philippines',
    'Philippine Data Privacy Act raffle',
    'RA 10173 raffle platform',
    'online raffle data protection Philippines',
    'MyLuckyWheels data policy',
    'raffle personal data Philippines',
    'BSP licensed payment raffle Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/privacy' },
  openGraph: {
    title: 'Privacy Policy — MyLuckyWheels Online Raffle Philippines',
    description: 'How MyLuckyWheels collects, uses, and protects your data. Compliant with the Philippine Data Privacy Act of 2012. BSP-licensed payments, AES-256 encryption.',
    url: 'https://myluckywheels.com/privacy',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Privacy Policy' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy — MyLuckyWheels Philippines',
    description: 'Your data is protected under the Philippine Data Privacy Act. TLS 1.3, AES-256, BSP-licensed payments. Read our full policy.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Privacy Policy — MyLuckyWheels',
  url: 'https://myluckywheels.com/privacy',
  description: 'Privacy Policy for MyLuckyWheels online raffle platform Philippines. Compliant with RA 10173.',
  publisher: {
    '@type': 'Organization',
    name: 'MyLuckyWheels',
    url: 'https://myluckywheels.com',
  },
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://myluckywheels.com' },
      { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: 'https://myluckywheels.com/privacy' },
    ],
  },
};

const SECTIONS = [
  {
    title: '1. Who We Are',
    body: 'MyLuckyWheels is operated by MyLuckyWheels (Build Your Success). We are committed to protecting your personal data in accordance with the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).',
  },
  {
    title: '2. Data We Collect',
    body: 'We collect information you provide when registering (name, email, phone number), payment transaction data processed by our BSP-licensed payment gateway, and usage data such as pages visited and tickets purchased. We do not store card numbers on our servers.',
  },
  {
    title: '3. How We Use Your Data',
    body: 'Your data is used to process ticket purchases, verify winner identity, send draw notifications and receipts, prevent fraud, and comply with legal obligations. We do not sell your personal data to third parties.',
  },
  {
    title: '4. Legal Basis for Processing',
    body: 'We process your data on the basis of contractual necessity (to fulfill your ticket purchase), legitimate interest (fraud prevention, platform security), and your consent where required by law.',
  },
  {
    title: '5. Data Sharing',
    body: 'We share data only with: (a) our BSP-licensed payment gateway to process payments; (b) government authorities when required by law; (c) service providers who assist in operating the Platform under strict confidentiality agreements.',
  },
  {
    title: '6. Data Retention',
    body: 'We retain your account data for as long as your account is active. Transaction records are kept for 7 years as required by Philippine tax and financial regulations. You may request deletion of non-essential data at any time.',
  },
  {
    title: '7. Security',
    body: 'All data is encrypted in transit using TLS 1.3 and at rest using AES-256. Access to personal data is restricted to authorised personnel only. We conduct regular security reviews.',
  },
  {
    title: '8. Your Rights',
    body: 'Under the Data Privacy Act, you have the right to access, correct, and erase your personal data; object to processing; and lodge a complaint with the National Privacy Commission (NPC). To exercise these rights, contact privacy@myluckywheels.com.',
  },
  {
    title: '9. Cookies',
    body: 'We use essential cookies to keep you logged in and remember your session. We do not use third-party advertising cookies. You can disable cookies in your browser settings, but some features may not function correctly.',
  },
  {
    title: '10. Children\'s Privacy',
    body: 'The Platform is not intended for users under 18. We do not knowingly collect data from minors. If we become aware that a minor has registered, we will delete their account immediately.',
  },
  {
    title: '11. Changes to This Policy',
    body: 'We may update this Privacy Policy from time to time. We will notify registered users of material changes via email. Continued use of the Platform after changes are posted constitutes acceptance.',
  },
  {
    title: '12. Contact & DPO',
    body: 'For privacy-related concerns, contact our Data Protection Officer at privacy@myluckywheels.com or write to us at our registered business address.',
  },
];

export default function PrivacyPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-8">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-6 h-6 text-brand-500" />
            <span className="text-brand-500 font-semibold text-sm uppercase tracking-widest">Legal</span>
          </div>
          <h1 className="text-5xl font-black text-white mb-4">
            Privacy <span className="gradient-text">Policy</span>
          </h1>
          <p className="text-white/60 text-lg max-w-xl">
            Last updated: June 2025. We are committed to protecting your personal data under the Philippine Data Privacy Act of 2012.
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
