import Link from 'next/link';
import Image from 'next/image';

function IconInstagram() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>;
}
function IconYoutube() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>;
}
function IconFacebook() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>;
}
function IconTiktok() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/></svg>;
}

const FOOTER_LINKS = {
  Company: [
    { href: '/about',   label: 'About BYS' },
    { href: '/trust',   label: 'Trust Center' },
    { href: '/events',  label: 'Events' },
    { href: '/contact', label: 'Contact Us' },
  ],
  Raffles: [
    { href: '/raffles',   label: 'Active Raffles' },
    { href: '/campaigns', label: 'Campaigns' },
    { href: '/faq',       label: 'How It Works' },
    { href: '/arena',     label: 'Live Arena' },
  ],
  Community: [
    { href: '/blog',              label: 'Blog' },
    { href: '/blog?tag=winners',  label: 'Winner Stories' },
    { href: '/blog?tag=tips',     label: 'Raffle Tips' },
    { href: '/blog?tag=news',     label: 'News & Updates' },
  ],
  Legal: [
    { href: '/terms',       label: 'Terms & Conditions' },
    { href: '/privacy',     label: 'Privacy Policy' },
    { href: '/responsible', label: 'Responsible Gaming' },
    { href: '/cookies',     label: 'Cookie Policy' },
  ],
};

const SOCIALS = [
  { href: 'https://facebook.com',  Icon: IconFacebook,  label: 'Facebook',  color: '#3A86FF' },
  { href: 'https://youtube.com',   Icon: IconYoutube,   label: 'YouTube',   color: '#FF006E' },
  { href: 'https://instagram.com', Icon: IconInstagram, label: 'Instagram', color: '#FB5607' },
  { href: 'https://tiktok.com',    Icon: IconTiktok,    label: 'TikTok',    color: '#FFBE0B' },
];

const CONFETTI_PIECES = [
  { left: '62%', delay: '0s',   dur: '3.2s', color: '#FFBE0B', size: 7,  shape: 'rect' },
  { left: '67%', delay: '0.4s', dur: '2.8s', color: '#FF006E', size: 5,  shape: 'circle' },
  { left: '72%', delay: '0.8s', dur: '3.5s', color: '#3A86FF', size: 6,  shape: 'rect' },
  { left: '77%', delay: '0.2s', dur: '2.6s', color: '#FB5607', size: 8,  shape: 'circle' },
  { left: '82%', delay: '1.0s', dur: '3.0s', color: '#8338EC', size: 5,  shape: 'rect' },
  { left: '87%', delay: '0.6s', dur: '3.8s', color: '#FFBE0B', size: 6,  shape: 'circle' },
  { left: '91%', delay: '1.4s', dur: '2.9s', color: '#FF006E', size: 7,  shape: 'rect' },
  { left: '95%', delay: '0.3s', dur: '3.3s', color: '#3A86FF', size: 5,  shape: 'circle' },
  { left: '65%', delay: '1.8s', dur: '2.7s', color: '#FB5607', size: 6,  shape: 'rect' },
  { left: '79%', delay: '1.2s', dur: '3.6s', color: '#8338EC', size: 8,  shape: 'circle' },
  { left: '70%', delay: '2.0s', dur: '3.1s', color: '#FFBE0B', size: 5,  shape: 'rect' },
  { left: '85%', delay: '1.6s', dur: '2.5s', color: '#FF006E', size: 7,  shape: 'circle' },
];

export function Footer() {
  return (
    <footer style={{ background: '#0a0a0a', borderTop: '1px solid rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden' }}>
      {/* Spinning wheel decoration */}
      <div style={{
        position: 'absolute', right: '-80px', bottom: '-60px',
        width: '340px', height: '340px',
        transform: 'rotate(-25deg)',
        pointerEvents: 'none', zIndex: 0,
      }}>
        <style>{`
          @keyframes wheelSpin {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
          @keyframes confettiFall {
            0%   { transform: translateY(-10px) rotate(0deg);   opacity: 1; }
            80%  { opacity: 1; }
            100% { transform: translateY(180px) rotate(720deg); opacity: 0; }
          }
        `}</style>
        <svg
          viewBox="0 0 200 200"
          style={{ width: '100%', height: '100%', animation: 'wheelSpin 18s linear infinite' }}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* 8 wheel segments */}
          {[
            { start: 0,   end: 45,  color: 'rgba(255,190,11,0.18)' },
            { start: 45,  end: 90,  color: 'rgba(255,0,110,0.18)' },
            { start: 90,  end: 135, color: 'rgba(58,134,255,0.18)' },
            { start: 135, end: 180, color: 'rgba(251,86,7,0.18)' },
            { start: 180, end: 225, color: 'rgba(131,56,236,0.18)' },
            { start: 225, end: 270, color: 'rgba(255,190,11,0.18)' },
            { start: 270, end: 315, color: 'rgba(255,0,110,0.18)' },
            { start: 315, end: 360, color: 'rgba(58,134,255,0.18)' },
          ].map(({ start, end, color }, i) => {
            const toRad = (d: number) => (d * Math.PI) / 180;
            const x1 = 100 + 90 * Math.cos(toRad(start));
            const y1 = 100 + 90 * Math.sin(toRad(start));
            const x2 = 100 + 90 * Math.cos(toRad(end));
            const y2 = 100 + 90 * Math.sin(toRad(end));
            return (
              <path key={i}
                d={`M100,100 L${x1},${y1} A90,90 0 0,1 ${x2},${y2} Z`}
                fill={color}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
              />
            );
          })}
          {/* Spoke lines */}
          {[0,45,90,135,180,225,270,315].map((deg, i) => {
            const toRad = (d: number) => (d * Math.PI) / 180;
            return (
              <line key={i}
                x1="100" y1="100"
                x2={100 + 90 * Math.cos(toRad(deg))}
                y2={100 + 90 * Math.sin(toRad(deg))}
                stroke="rgba(255,255,255,0.15)" strokeWidth="1"
              />
            );
          })}
          {/* Outer ring */}
          <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          {/* Inner hub */}
          <circle cx="100" cy="100" r="12" fill="rgba(255,190,11,0.3)" stroke="rgba(255,190,11,0.5)" strokeWidth="2" />
        </svg>
      </div>

      {/* Confetti pieces */}
      {CONFETTI_PIECES.map((p, i) => (
        <div key={i} style={{
          position: 'absolute', top: 0, left: p.left,
          width: p.size, height: p.shape === 'rect' ? p.size * 1.6 : p.size,
          borderRadius: p.shape === 'circle' ? '50%' : '2px',
          background: p.color,
          opacity: 0.7,
          animation: `confettiFall ${p.dur} ${p.delay} ease-in infinite`,
          pointerEvents: 'none', zIndex: 1,
        }} />
      ))}

      {/* Top gradient accent line */}
      <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, #FFBE0B, #FB5607, #FF006E, #8338EC, transparent)' }} />

      <div className="container-bys py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12">

          {/* Brand column */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center mb-5">
              <Image
                src="/logo-desktop.png"
                alt="MyLuckyWheels"
                width={200}
                height={52}
                className="h-13 w-auto object-contain"
                priority
              />
            </Link>

            <p className="text-white/40 text-sm leading-relaxed max-w-xs mb-6">
              The Philippines&apos; most trusted vehicle raffle platform. Licensed, transparent, and fair — every draw, every time.
            </p>

            {/* Trust badges */}
            <div className="flex flex-wrap gap-2 mb-6">
              {['DTI Registered', 'Live Verified Draws', '180K+ Members'].map((badge) => (
                <span key={badge}
                  className="px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{ background: 'rgba(255,190,11,0.08)', borderColor: 'rgba(255,190,11,0.2)', color: '#FFBE0B' }}>
                  {badge}
                </span>
              ))}
            </div>

            {/* Socials */}
            <div className="flex gap-2 mb-6">
              {SOCIALS.map(({ href, Icon, label, color }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:scale-110"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color }}>
                  <Icon />
                </a>
              ))}
            </div>

            {/* Payment partners */}
            <div>
              <p className="text-white/30 text-xs font-semibold uppercase tracking-widest mb-3">Payment Partners</p>
              <div className="flex flex-col gap-3">
                {[
                  { src: 'https://framerusercontent.com/images/Uz7njVfuJVCuD7DBTwVsNqHBMaE.png?width=212&height=84',                          alt: 'HitPay',   w: 106, h: 42 },
                  { src: 'https://framerusercontent.com/images/ci2q2Tf3aNP9Ob5oWeqmhSZfc.png?scale-down-to=512&width=600&height=97',         alt: 'QRPh / InstaPay / PESONet', w: 180, h: 29 },
                  { src: 'https://framerusercontent.com/images/GM9K4b0LutAZLcmm6ylDwTwfUE.png?width=380&height=80',                          alt: 'Visa / Mastercard / GCash', w: 143, h: 30 },
                ].map(({ src, alt, w, h }) => (
                  <div key={alt} className="flex items-center px-1 py-1">
                    <Image src={src} alt={alt} width={w} height={h}
                      className="w-auto object-contain transition-opacity"
                      style={{ maxHeight: '32px' }}
                      unoptimized
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-bold text-sm mb-4 tracking-wide">{title}</h4>
              <ul className="space-y-2.5">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href}
                      className="text-white/40 hover:text-white text-sm transition-colors duration-150 hover:translate-x-0.5 inline-block">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-14 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <p className="text-white/25 text-xs">
            © {new Date().getFullYear()} BYS — Build Your Success. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs text-white/25">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Licensed & Regulated
            </span>
            <span>Philippines · DTI Registered</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
