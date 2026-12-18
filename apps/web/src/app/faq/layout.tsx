import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ — Online Raffle Philippines Questions Answered | MyLuckyWheels',
  description: 'Got questions about online raffles in the Philippines? Find answers about how to join, payment methods, draw process, winning, and more at MyLuckyWheels — DTI-registered & 100% legit.',
  keywords: [
    'online raffle Philippines FAQ',
    'how to join online raffle Philippines',
    'raffle Philippines questions',
    'is online raffle legit Philippines',
    'how to win car raffle Philippines',
    'raffle payment Philippines GCash',
    'DTI registered raffle FAQ',
    'MyLuckyWheels FAQ',
    'online raffle rules Philippines',
    'raffle draw process Philippines',
  ],
  alternates: { canonical: 'https://myluckywheels.com/faq' },
  openGraph: {
    title: 'FAQ — Online Raffle Philippines Questions Answered | MyLuckyWheels',
    description: 'Everything you need to know about joining online raffles in the Philippines. How it works, payments, draws, and winning explained.',
    url: 'https://myluckywheels.com/faq',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels FAQ Philippines' }],
    type: 'website',
    locale: 'en_PH',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Online Raffle Philippines FAQ — MyLuckyWheels',
    description: 'How to join, how to pay, how draws work, how to claim prizes. All your raffle questions answered.',
    images: ['https://myluckywheels.com/og-image.jpg'],
  },
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
