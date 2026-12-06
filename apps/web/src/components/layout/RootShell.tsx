'use client';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileNav } from './MobileNav';
import { Zap, Star, Trophy, Flame } from 'lucide-react';

const STRIP_ITEMS = [
  { icon: Zap,    text: 'More tickets = More chances of winning!' },
  { icon: Star,   text: 'Every slot is a shot at your dream car' },
  { icon: Flame,  text: 'Stack your odds — grab multiple slots now' },
  { icon: Trophy, text: 'One winner per draw — could be YOU' },
  { icon: Zap,    text: 'More tickets = More chances of winning!' },
  { icon: Star,   text: 'Every slot is a shot at your dream car' },
  { icon: Flame,  text: 'Stack your odds — grab multiple slots now' },
  { icon: Trophy, text: 'One winner per draw — could be YOU' },
];

function PromoStrip() {
  return (
    <div className="sticky top-[var(--nav-height)] z-40 overflow-hidden promo-strip-bg border-b border-brand-500/20">
      <div className="promo-strip-track">
        {STRIP_ITEMS.map((item, i) => {
          const Icon = item.icon;
          return (
            <span key={i} className="promo-strip-item">
              <Icon className="w-3.5 h-3.5 flex-shrink-0 promo-strip-icon" />
              <span>{item.text}</span>
              <span className="promo-strip-sep">✦</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isLiveArena = pathname.startsWith('/arena/live');
  const isAuth = pathname.startsWith('/auth');

  if (isAdmin || isLiveArena || isAuth) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <PromoStrip />
      {/* pb-[calc(4rem+env(safe-area-inset-bottom))] reserves space for MobileNav on mobile */}
      <main className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
      <Footer />
      <MobileNav />
    </>
  );
}
