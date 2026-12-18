import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us — MyLuckyWheels Philippines Online Raffle Support',
  description: 'Contact MyLuckyWheels Philippines for raffle inquiries, slot purchase help, winner claims, or partnerships. Fast response via email, phone, Viber, or Facebook.',
  keywords: [
    'contact MyLuckyWheels Philippines',
    'online raffle support Philippines',
    'raffle customer service Philippines',
    'MyLuckyWheels contact',
    'raffle winner claim Philippines',
    'online raffle help Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/contact' },
  openGraph: {
    title: 'Contact Us — MyLuckyWheels Philippines Online Raffle Support',
    description: 'Get in touch with the MyLuckyWheels team. We respond within 24 hours for general inquiries and 4 hours for winner claims.',
    url: 'https://myluckywheels.com/contact',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'Contact MyLuckyWheels Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
