'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, LogOut, User, ChevronDown,
  Home, Tv2, Megaphone, CalendarDays, ShieldCheck, Settings, Menu, X, Trophy,
} from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';
import { useAuth } from '@/context/AuthContext';

const BASE_NAV_LINKS = [
  { href: '/',          label: 'Home',        icon: Home },
  { href: '/raffles',   label: 'Raffles',     icon: TicketIcon },
  { href: '/arena',     label: 'Live Arena',  icon: Tv2 },
  { href: '/winners',   label: 'Winners',     icon: Trophy },
  { href: '/campaigns', label: 'Campaigns',   icon: Megaphone },
  { href: '/events',    label: 'Events',      icon: CalendarDays },
  { href: '/trust',     label: 'Trust',       icon: ShieldCheck },
];

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export function Navbar() {
  const [scrolled,      setScrolled]      = useState(false);
  const [userMenu,      setUserMenu]      = useState(false);
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [hasWinners,    setHasWinners]    = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  // Show Winners link only when published stories exist
  useEffect(() => {
    fetch(`${BASE}/admin/winner-stories/public`)
      .then((r) => r.json())
      .then((d) => setHasWinners(Array.isArray(d) && d.length > 0))
      .catch(() => {});
  }, []);

  const NAV_LINKS = hasWinners
    ? BASE_NAV_LINKS
    : BASE_NAV_LINKS.filter((l) => l.href !== '/winners');

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setUserMenu(false); setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenu(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <>
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          scrolled
            ? 'shadow-[0_4px_32px_rgba(0,0,0,0.5)]'
            : '',
        )}
        style={{
          height: '72px',
          paddingTop: 'env(safe-area-inset-top)',
          background: scrolled
            ? 'linear-gradient(135deg, rgba(255,190,11,0.97) 0%, rgba(251,86,7,0.97) 50%, rgba(255,0,110,0.97) 100%)'
            : 'linear-gradient(135deg, #FFBE0B 0%, #FB5607 50%, #FF006E 100%)',
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
        }}
      >
        <div className="container-bys h-full flex items-center justify-between gap-2">

          {/* Logo */}
          <Link href="/" className="flex items-center flex-shrink-0">
            {/* Desktop logo — full wordmark */}
            <div className="hidden md:block">
              <Image
                src="/logo-desktop.png"
                alt="MyLuckyWheels"
                width={260}
                height={68}
                className="h-16 w-auto object-contain transition-transform duration-200 hover:scale-110"
                priority
              />
            </div>
            {/* Mobile logo — prize wheel icon */}
            <div className="md:hidden">
              <Image
                src="/icons/logo-icon.png"
                alt="MyLuckyWheels"
                width={44}
                height={44}
                className="h-11 w-auto object-contain"
                priority
              />
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-0.5 mx-4">
            {NAV_LINKS.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <Link key={href} href={href}
                  className={cn(
                    'relative px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150',
                    active
                      ? 'text-white bg-white/25'
                      : 'text-white/80 hover:text-white hover:bg-white/15',
                  )}>
                  {label}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-0.5 rounded-full bg-white" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop right */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setUserMenu((v) => !v)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 transition-all"
                >
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[#FB5607] text-xs font-black bg-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-white text-sm font-semibold max-w-[90px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className={cn('w-3.5 h-3.5 text-white/40 transition-transform', userMenu && 'rotate-180')} />
                </button>

                {userMenu && (
                  <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fade-in"
                    style={{ background: '#111111' }}>
                    <div className="px-4 py-3 border-b border-white/8">
                      <p className="text-white text-sm font-semibold truncate">{user.name}</p>
                      <p className="text-white/40 text-xs truncate">{user.email}</p>
                    </div>
                    <Link href="/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-white/60 hover:text-white hover:bg-white/5 text-sm transition-colors">
                      <LayoutDashboard className="w-4 h-4" /> Dashboard
                    </Link>
                    <Link href="/dashboard/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-white/60 hover:text-white hover:bg-white/5 text-sm transition-colors">
                      <User className="w-4 h-4" /> Profile
                    </Link>
                    {(user.role === 'ADMIN' || user.role === 'SUB_ADMIN') && (
                      <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors"
                        style={{ color: '#8338EC' }}>
                        <Settings className="w-4 h-4" /> Admin Console
                      </Link>
                    )}
                    <div className="border-t border-white/8">
                      <button onClick={logout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-white/60 hover:text-red-400 hover:bg-red-500/5 text-sm transition-colors">
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/auth/login"
                  className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white/90 hover:text-white hover:bg-white/15 transition-colors">
                  Sign In
                </Link>
                <Link href="/auth/register"
                  className="px-4 py-2 rounded-lg text-sm font-bold transition-all hover:scale-[1.03] active:scale-[0.98] bg-white text-[#FB5607] shadow-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile right */}
          <div className="md:hidden flex items-center gap-2">
            {user ? (
              <Link href="/dashboard/profile"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black"
                style={{ background: 'linear-gradient(135deg, #FFBE0B, #FB5607)' }}>
                {user.name.charAt(0).toUpperCase()}
              </Link>
            ) : (
              <Link href="/auth/login"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#FB5607] bg-white">
                Sign In
              </Link>
            )}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="absolute left-0 right-0 border-b border-white/20 shadow-2xl"
            style={{ top: '72px', background: 'linear-gradient(135deg, #FB5607 0%, #FF006E 100%)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="container-bys py-4 flex flex-col gap-1">
              {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link key={href} href={href}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all',
                      active ? 'text-white bg-white/25' : 'text-white/80 hover:text-white hover:bg-white/15',
                    )}>
                    {href === '/raffles'
                      ? <TicketIcon size={16} />
                      : <Icon className="w-4 h-4" />}
                    {label}
                    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: '#FFBE0B' }} />}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
