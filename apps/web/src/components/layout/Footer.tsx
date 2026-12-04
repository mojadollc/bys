import Link from 'next/link';
import { Ticket } from 'lucide-react';

function IconInstagram() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>;
}
function IconTwitter() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>;
}
function IconYoutube() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>;
}
function IconFacebook() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>;
}

const FOOTER_LINKS = {
  Company: [
    { href: '/about', label: 'About BYS' },
    { href: '/trust', label: 'Trust Center' },
    { href: '/events', label: 'Events' },
    { href: '/contact', label: 'Contact Us' },
  ],
  Raffles: [
    { href: '/raffles', label: 'Active Raffles' },
    { href: '/campaigns', label: 'Campaigns' },
    { href: '/faq', label: 'How It Works' },
  ],
  Legal: [
    { href: '/terms', label: 'Terms & Conditions' },
    { href: '/privacy', label: 'Privacy Policy' },
    { href: '/responsible', label: 'Responsible Gaming' },
    { href: '/cookies', label: 'Cookie Policy' },
  ],
};

const SOCIALS = [
  { href: 'https://instagram.com', Icon: IconInstagram, label: 'Instagram' },
  { href: 'https://twitter.com',   Icon: IconTwitter,   label: 'Twitter' },
  { href: 'https://youtube.com',   Icon: IconYoutube,   label: 'YouTube' },
  { href: 'https://facebook.com',  Icon: IconFacebook,  label: 'Facebook' },
];

export function Footer() {
  return (
    <footer style={{ background: '#1e293b', borderTop: '1px solid #334155' }}>
      <div className="container-bys py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand">
                <Ticket className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">BYS<span className="text-brand-500">.</span></span>
            </Link>
            <p className="text-slate-300 text-sm leading-relaxed max-w-xs mb-6">
              Build Your Success. The Philippines&apos; most trusted vehicle raffle platform. Licensed, transparent, and fair.
            </p>
            <div className="flex gap-3">
              {SOCIALS.map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:border-brand-500 transition-all"
                  style={{ background: '#334155', border: '1px solid #475569' }}
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-semibold text-sm mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="text-slate-400 hover:text-white text-sm transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500" style={{ borderTop: '1px solid #334155' }}>
          <p>© {new Date().getFullYear()} BYS — Build Your Success. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-slow" />
              Licensed & Regulated
            </span>
            <span>Philippines · DTI Registered</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
