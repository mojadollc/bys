import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Winners — Real People, Real Prizes | MyLuckyWheels Philippines',
  description:
    'Meet the real winners of MyLuckyWheels online raffles in the Philippines. Every draw is live-verified on Facebook & YouTube. See who won their dream car — you could be next!',
  keywords: [
    'raffle winners Philippines',
    'online raffle winners',
    'MyLuckyWheels winners',
    'car raffle winner Philippines',
    'legit raffle Philippines winners',
    'live draw winner Philippines',
    'win a car Philippines proof',
    'raffle testimonials Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/winners' },
  openGraph: {
    title: 'Real Winners — MyLuckyWheels Online Raffle Philippines',
    description:
      'Real people winning real cars. Every MyLuckyWheels draw is live-streamed and independently verified. See our winners and join the next raffle!',
    url: 'https://myluckywheels.com/winners',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Winners Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Real Winners — MyLuckyWheels Online Raffle Philippines',
    description: 'Real people winning real cars. Join the next live draw at myluckywheels.com.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

export default function WinnersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
