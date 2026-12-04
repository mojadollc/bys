'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, LogOut, User, ChevronDown,
  Home, Car, Tv2, Megaphone, CalendarDays, ShieldCheck, Settings, Ticket,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const NAV_LINKS = [
  { href: '/',          label: 'Home',        icon: Home },
  { href: '/raffles',   label: 'Raffles',      icon: Ticket },
  { href: '/vehicles',  label: 'Vehicles',     icon: Car },
  { href: '/arena',     label: 'Live Arena',   icon: Tv2 },
  { href: '/campaigns', label: 'Campaigns',    icon: Megaphone },
  { href: '/events',    label: 'Events',       icon: CalendarDays },
  { href: '/trust',     label: 'Trust Center', icon: ShieldCheck },
];

export function Navbar() {
  const [scrolled,  setScrolled]  = useState(false);
  const [userMenu,  setUserMenu]  = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setUserMenu(false); }, [pathname]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenu(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white border-b border-slate-200 shadow-sm'
          : 'bg-white/95 backdrop-blur-md border-b border-slate-200',
      )}
      style={{
        height: 'var(--nav-height)',
        paddingTop: 'env(safe-area-inset-top)',
      }}
    >
      <div className="container-bys h-full flex items-center justify-between">

        {/* Logo — wordmark on desktop, icon + text on mobile */}
        <Link href="/" className="flex items-center gap-2.5 group flex-shrink-0">
          {/* Mobile: icon mark */}
          <div className="relative w-9 h-9 flex-shrink-0 group-hover:scale-105 transition-transform sm:hidden">
            <Image
              src="/icons/logo-icon.png"
              alt="MyLuckyWheels icon"
              fill
              className="object-contain"
              priority
            />
          </div>
          {/* Mobile: text fallback */}
          <span className="sm:hidden text-base font-black text-slate-900 tracking-tight">
            MyLucky<span className="text-brand-500">Wheels</span>
          </span>
          {/* Desktop: full wordmark only */}
          <div className="hidden sm:block relative h-16 w-80 group-hover:scale-105 transition-transform">
            <Image
              src="/logo.png"
              alt="MyLuckyWheels"
              fill
              className="object-contain object-left"
              priority
            />
          </div>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ href, label }) => (
            <Link key={href} href={href}
              className={cn(
                'text-sm font-medium transition-colors duration-150 relative',
                'text-slate-600 hover:text-slate-900',
                'after:absolute after:bottom-0 after:left-0 after:w-0 after:h-0.5 after:bg-brand-500 after:transition-all after:duration-200 hover:after:w-full',
                pathname === href && 'text-slate-900 after:w-full',
              )}>
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop right — user menu */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setUserMenu((v) => !v)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 hover:border-brand-500/50 transition-all"
              >
                <div className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-slate-800 text-sm font-medium max-w-[100px] truncate">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className={cn('w-3.5 h-3.5 text-slate-400 transition-transform', userMenu && 'rotate-180')} />
              </button>

              {userMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-slate-900 text-sm font-semibold truncate">{user.name}</p>
                    <p className="text-slate-500 text-xs truncate">{user.email}</p>
                  </div>
                  <Link href="/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-sm transition-colors">
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  <Link href="/dashboard/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-sm transition-colors">
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  {(user.role === 'ADMIN' || user.role === 'SUB_ADMIN') && (
                    <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 text-sm transition-colors">
                      <Settings className="w-4 h-4" /> Admin Console
                    </Link>
                  )}
                  <div className="border-t border-slate-100">
                    <button onClick={logout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-slate-600 hover:text-red-600 hover:bg-red-50 text-sm transition-colors">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/auth/login" className="btn-ghost text-sm">Sign In</Link>
              <Link href="/auth/register" className="btn-primary text-sm py-2 px-5">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile right — avatar or sign-in */}
        <div className="md:hidden flex items-center">
          {user ? (
            <Link href="/dashboard/profile"
              className="w-9 h-9 rounded-full bg-brand-gradient flex items-center justify-center text-white text-sm font-black shadow-brand">
              {user.name.charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link href="/auth/login"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-bold shadow-sm">
              Sign In
            </Link>
          )}
        </div>

      </div>
    </header>
  );
}
