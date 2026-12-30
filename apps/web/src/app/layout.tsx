import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { PWAProvider, PWAInstallBanner } from '@/components/pwa/PWAProvider';
import { RootShell } from '@/components/layout/RootShell';
import { ChristmasOverlay } from '@/components/ui/ChristmasOverlay';
import { FcmPrompt } from '@/components/pwa/FcmPrompt';
import LiveBuyerToast from '@/components/ui/LiveBuyerToast';

const SITE_URL = 'https://myluckywheels.com';
const OG_IMAGE = `${SITE_URL}/og-image.jpg`; // 1200×630 — place this file in /public/

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'MyLuckyWheels — #1 Online Raffle Philippines | Win a Car Today',
    template: '%s | MyLuckyWheels Philippines',
  },
  description:
    'MyLuckyWheels is the Philippines\' most trusted online raffle platform. Buy raffle tickets online, join live car raffles, and win luxury vehicles. DTI-registered, 100% transparent live draws. Subok na!',
  keywords: [
    // 🇵🇭 High-volume PH raffle keywords
    'online raffle Philippines',
    'raffle Philippines 2025',
    'buy raffle ticket online Philippines',
    'car raffle Philippines',
    'win a car Philippines',
    'legit online raffle Philippines',
    'DTI registered raffle',
    'live draw raffle Philippines',
    'luxury raffle Philippines',
    'online raffle legit',
    // Brand
    'MyLuckyWheels',
    'myluckywheels.com',
    'BYS raffle',
    'Build Your Success raffle',
    // Long-tail / intent
    'how to join online raffle Philippines',
    'win car raffle online',
    'affordable car raffle Philippines',
    'raffle ticket Philippines cheap',
    'online raffle with live draw',
    'transparent raffle Philippines',
    'raffle na may live draw',
    'manalo ng kotse Philippines',
    'online raffle na legit 2025',
    'digital raffle system Philippines',
    // Competitor-adjacent
    'prize wheel Philippines',
    'lucky draw Philippines',
    'sweepstakes Philippines',
    'online lottery Philippines',
  ],
  authors: [{ name: 'MyLuckyWheels', url: SITE_URL }],
  creator: 'MyLuckyWheels',
  publisher: 'MyLuckyWheels',
  category: 'Entertainment',
  manifest: '/manifest.webmanifest',
  alternates: { canonical: SITE_URL },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'MyLuckyWheels' },
  formatDetection: { telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en_PH',
    url: SITE_URL,
    siteName: 'MyLuckyWheels',
    title: 'MyLuckyWheels — #1 Online Raffle Philippines | Win a Car Today',
    description:
      'Join the Philippines\' most trusted online car raffle. Buy a slot, watch the live draw, and drive home your dream vehicle. DTI-registered & 100% legit.',
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'MyLuckyWheels — Online Car Raffle Philippines',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@myluckywheels',
    creator: '@myluckywheels',
    title: 'MyLuckyWheels — Win a Car in the Philippines\' #1 Online Raffle',
    description:
      'Buy a raffle slot online. Watch the live draw. Win your dream car. DTI-registered & 100% transparent.',
    images: [OG_IMAGE],
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    // iOS splash screens
    'apple-touch-startup-image': '/icons/icon-512.png',
    // Google Search Console verification — replace with your actual token
    // 'google-site-verification': 'YOUR_GOOGLE_VERIFICATION_TOKEN',
    // Bing Webmaster Tools verification
    // 'msvalidate.01': 'YOUR_BING_VERIFICATION_TOKEN',
  },
  icons: {
    icon: [
      { url: '/favicon.png',        sizes: '32x32',   type: 'image/png' },
      { url: '/icons/icon-72.png',  sizes: '72x72',   type: 'image/png' },
      { url: '/icons/icon-96.png',  sizes: '96x96',   type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: [
      { url: '/icons/icon-152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)',  color: '#ffffff' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': 'https://myluckywheels.com/#organization',
      name: 'MyLuckyWheels',
      alternateName: 'MyLuckyWheels Raffle',
      url: 'https://myluckywheels.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://myluckywheels.com/logo.png',
        width: 512,
        height: 512,
      },
      image: 'https://myluckywheels.com/og-image.jpg',
      description: "The Philippines' #1 DTI-registered online car raffle platform. Live-streamed draws, SHA-256 verified, 100% transparent.",
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Quezon City',
        addressRegion: 'Metro Manila',
        addressCountry: 'PH',
      },
      areaServed: { '@type': 'Country', name: 'Philippines' },
      priceRange: '₱₱',
      sameAs: [
        'https://www.facebook.com/myluckywheels',
        'https://www.instagram.com/myluckywheels',
        'https://www.youtube.com/@myluckywheels',
        'https://www.tiktok.com/@myluckywheels',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        availableLanguage: ['English', 'Filipino'],
        email: 'hello@myluckywheels.com',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://myluckywheels.com/#website',
      url: 'https://myluckywheels.com',
      name: 'MyLuckyWheels',
      description: "The Philippines' #1 online car raffle platform",
      publisher: { '@id': 'https://myluckywheels.com/#organization' },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: 'https://myluckywheels.com/raffles?q={search_term_string}' },
        'query-input': 'required name=search_term_string',
      },
      inLanguage: 'en-PH',
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is MyLuckyWheels legit?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. MyLuckyWheels is DTI-registered and conducts 100% live-streamed draws on Facebook and YouTube with SHA-256 hash verification. Every raffle has a guaranteed winner.',
          },
        },
        {
          '@type': 'Question',
          name: 'How do I join an online raffle in the Philippines?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Register at myluckywheels.com, browse active raffles, pick a slot number, pay securely via GCash, Maya, or card through HitPay, and watch the live draw on draw day.',
          },
        },
        {
          '@type': 'Question',
          name: 'How much is a raffle ticket at MyLuckyWheels?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Ticket prices vary per raffle. Check the active raffles page at myluckywheels.com/raffles for current pricing. Each slot corresponds to one unique ticket number.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does the draw work?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Before every draw, a SHA-256 hash of all paid ticket IDs is published publicly. The draw is then conducted live on Facebook and YouTube with an independent witness. A winner is randomly selected from the verified ticket pool. Results are final and publicly verifiable.',
          },
        },
        {
          '@type': 'Question',
          name: 'What payment methods are accepted?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'MyLuckyWheels accepts GCash, Maya (PayMaya), Visa, Mastercard, and bank transfer (BDO/BPI) via our BSP-licensed payment gateway HitPay.',
          },
        },
        {
          '@type': 'Question',
          name: 'What happens if I win?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Winners are notified within 1 hour of the draw. You must submit a valid government-issued ID and complete the claim process within 30 days. MyLuckyWheels handles the vehicle transfer and delivers the prize to your address anywhere in the Philippines within 30 days of claim approval.',
          },
        },
        {
          '@type': 'Question',
          name: 'What if the raffle is cancelled?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'If a raffle is cancelled for any reason, every slot holder receives a full refund within 5 business days to their original payment method. No exceptions.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I verify the draw result myself?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Before every draw, we publish a SHA-256 hash of the complete ticket pool. After the draw, you can download the full ticket list and hash it yourself using any SHA-256 tool to confirm it matches the pre-draw snapshot. Visit myluckywheels.com/arena to verify past draws.',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Mona+Sans:ital,wdth,wght@0,75..125,200..900;1,75..125,200..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-slate-900 font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AuthProvider>
          <PWAProvider />
          <ChristmasOverlay />
          <FcmPrompt />
          <LiveBuyerToast />
          {/* PWAInstallBanner wraps everything so MobileNav can access the install context */}
          <PWAInstallBanner>
            <RootShell>{children}</RootShell>
          </PWAInstallBanner>
        </AuthProvider>
      </body>
    </html>
  );
}
