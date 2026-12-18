import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Winners — Real Car Raffle Winners Philippines | MyLuckyWheels',
  description: 'Meet the real winners of MyLuckyWheels online car raffles in the Philippines. Every winner is verified live on Facebook & YouTube. DTI-registered, 100% legit. Could you be next?',
  keywords: [
    'raffle winners Philippines',
    'car raffle winner Philippines',
    'online raffle winner Philippines',
    'MyLuckyWheels winners',
    'legit raffle winner Philippines',
    'win car Philippines proof',
    'raffle winner stories Philippines',
    'live draw winner Philippines',
    'real raffle winner Philippines 2025',
  ],
  alternates: { canonical: 'https://myluckywheels.com/winners' },
  openGraph: {
    title: 'Winners — Real Car Raffle Winners Philippines | MyLuckyWheels',
    description: 'Real people, real cars, real wins. See all verified raffle winners at MyLuckyWheels Philippines. Every draw is live-streamed and 100% transparent.',
    url: 'https://myluckywheels.com/winners',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Raffle Winners Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Real Car Raffle Winners Philippines — MyLuckyWheels',
    description: 'Real people winning real cars. Every winner verified live. Join the next draw at myluckywheels.com.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

export default function WinnersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
