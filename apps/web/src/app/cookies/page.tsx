import type { Metadata } from 'next';
import { Cookie } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cookie Policy — MyLuckyWheels',
  description: 'Learn how MyLuckyWheels uses cookies to keep you signed in and improve your experience. We do not use advertising or tracking cookies.',
  alternates: { canonical: 'https://myluckywheels.com/cookies' },
  openGraph: {
    title: 'Cookie Policy — MyLuckyWheels',
    description: 'How MyLuckyWheels uses cookies. No advertising cookies. No third-party tracking.',
    url: 'https://myluckywheels.com/cookies',
    siteName: 'MyLuckyWheels',
    images: [{ url: 'https://myluckywheels.com/og-image.jpg', width: 1200, height: 630, alt: 'MyLuckyWheels Cookie Policy' }],
    type: 'website',
    locale: 'en_PH',
  },
};

const SECTIONS = [
  {
    title: '1. What Are Cookies',
    body: 'Cookies are small text files stored on your device when you visit a website. They help the site remember your preferences and keep you logged in between visits.',
  },
  {
    title: '2. Cookies We Use',
    body: 'We use only essential cookies required to operate the platform. These include a session cookie to keep you logged in, a CSRF token cookie to protect form submissions, and a preference cookie to remember your language and display settings. No advertising or analytics cookies are used.',
  },
  {
    title: '3. Cookies We Do NOT Use',
    body: 'We do not use third-party advertising cookies, social media tracking pixels, or behavioural profiling cookies. We do not share cookie data with advertisers or data brokers.',
  },
  {
    title: '4. Session Cookies vs Persistent Cookies',
    body: 'Session cookies are deleted when you close your browser. Persistent cookies remain on your device for a set period (up to 30 days for our login cookie) so you do not have to sign in every visit. You can delete persistent cookies at any time via your browser settings.',
  },
  {
    title: '5. Managing Cookies',
    body: 'You can disable or delete cookies through your browser settings at any time. Note that disabling essential cookies will prevent you from staying logged in and may affect core platform functionality such as purchasing slots.',
  },
  {
    title: '6. Third-Party Services',
    body: 'Our payment gateway (HitPay) may set its own cookies during the checkout process to secure your payment session. These cookies are governed by HitPay\'s own privacy and cookie policy and are deleted once your payment session ends.',
  },
  {
    title: '7. Changes to This Policy',
    body: 'We may update this Cookie Policy from time to time. Any changes will be posted on this page with an updated date. Continued use of the platform after changes are posted constitutes your acceptance.',
  },
  {
    title: '8. Contact',
    body: 'For questions about our use of cookies, email us at privacy@myluckywheels.com.',
  },
];

export default function CookiesPage() {
  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-8">
          <div className="flex items-center gap-2 mb-4">
            <Cookie className="w-6 h-6 text-brand-500" />
            <span className="text-brand-500 font-semibold text-sm uppercase tracking-widest">Legal</span>
          </div>
          <h1 className="text-5xl font-black text-white mb-4">
            Cookie <span className="gradient-text">Policy</span>
          </h1>
          <p className="text-white/60 text-lg max-w-xl">
            Last updated: June 2025. We keep it simple — only the cookies we need to run the platform.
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
