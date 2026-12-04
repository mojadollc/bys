import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { PWAProvider, PWAInstallBanner } from '@/components/pwa/PWAProvider';
import { RootShell } from '@/components/layout/RootShell';
import { ChristmasOverlay } from '@/components/ui/ChristmasOverlay';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') ?? 'https://bys.beegoo.app'),
  title: { default: 'BYS — Win Your Dream Car', template: '%s | BYS Raffle' },
  description: "Build Your Success. The Philippines' most trusted vehicle raffle platform. Licensed, transparent, and fair.",
  keywords: ['raffle', 'car raffle', 'win a car', 'BYS', 'vehicle raffle', 'Philippines raffle'],
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'BYS Raffle' },
  formatDetection: { telephone: false },
  other: [
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
  ],
  openGraph: {
    title: 'BYS — Win Your Dream Car',
    description: 'Enter our luxury vehicle raffles from just $25. Licensed, transparent, and fair.',
    type: 'website',
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: 'BYS Raffle' }],
  },
  twitter: {
    card: 'summary',
    title: 'BYS — Win Your Dream Car',
    description: 'Enter our luxury vehicle raffles from just $25.',
    images: ['/icons/icon-512.png'],
  },
  icons: {
    icon: [
      { url: '/icons/icon-72.png', sizes: '72x72', type: 'image/png' },
      { url: '/icons/icon-96.png', sizes: '96x96', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/icon-152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    other: [{ rel: 'mask-icon', url: '/icons/icon.svg', color: '#f97316' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)',  color: '#0a0a0a' },
    { media: '(prefers-color-scheme: light)', color: '#f97316' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-dark-900 text-white font-sans antialiased">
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
