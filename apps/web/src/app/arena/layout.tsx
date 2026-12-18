import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Live Draw Arena — Watch Online Raffle Draws Philippines | MyLuckyWheels',
  description: 'Watch live raffle draws at MyLuckyWheels Philippines. SHA-256 verified ticket pools, independent witnesses, and real-time results. The most transparent online raffle draw in the Philippines.',
  keywords: [
    'live raffle draw Philippines',
    'online raffle draw Philippines',
    'live draw raffle Philippines 2025',
    'watch raffle draw online Philippines',
    'transparent raffle draw Philippines',
    'SHA-256 raffle verification Philippines',
    'MyLuckyWheels live arena',
    'raffle draw results Philippines',
    'legit live draw Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/arena' },
  openGraph: {
    title: 'Live Draw Arena — Watch Online Raffle Draws Philippines | MyLuckyWheels',
    description: 'Watch live, SHA-256 verified raffle draws. Independent witnesses. Real-time results. The most transparent online raffle in the Philippines.',
    url: 'https://myluckywheels.com/arena',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Live Draw Arena' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Live Raffle Draw Arena Philippines — MyLuckyWheels',
    description: 'Watch live draws, verify results with SHA-256 hashes. 100% transparent online raffle Philippines.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

export default function ArenaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
