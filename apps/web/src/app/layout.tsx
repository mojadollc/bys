import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { PWAProvider, PWAInstallBanner } from '@/components/pwa/PWAProvider';
import { RootShell } from '@/components/layout/RootShell';
import { ChristmasOverlay } from '@/components/ui/ChristmasOverlay';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') ?? 'https://myluckywheels.com'),
  title: { default: 'MyLuckyWheels — Win Your Dream Prize', template: '%s | MyLuckyWheels' },
  description: "MyLuckyWheels.com — The Philippines' most trusted luxury raffle platform. Licensed, transparent, and fair.",
  keywords: ['raffle', 'lucky wheel', 'win a car', 'MyLuckyWheels', 'prize wheel', 'Philippines raffle'],
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'MyLuckyWheels' },
  formatDetection: { telephone: false },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
  openGraph: {
    title: 'MyLuckyWheels — Win Your Dream Prize',
    description: 'Enter our luxury raffles from just $25. Licensed, transparent, and fair.',
    type: 'website',
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: 'MyLuckyWheels' }],
  },
  twitter: {
    card: 'summary',
    title: 'MyLuckyWheels — Win Your Dream Prize',
    description: 'Enter our luxury raffles from just $25.',
    images: ['/icons/icon-512.png'],
  },
  icons: {
    icon: [
      { url: '/icons/icon-72.png',  sizes: '72x72',  type: 'image/png' },
      { url: '/icons/icon-96.png',  sizes: '96x96',  type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/icon-152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-white text-slate-900 font-sans antialiased">
        <AuthProvider>
          <PWAProvider />
          <ChristmasOverlay />
          {/* PWAInstallBanner wraps everything so MobileNav can access the install context */}
          <PWAInstallBanner>
            <RootShell>{children}</RootShell>
          </PWAInstallBanner>
        </AuthProvider>
      </body>
    </html>
  );
}
