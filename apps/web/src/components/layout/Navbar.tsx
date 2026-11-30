'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Menu, X, Ticket, LayoutDashboard, LogOut, User, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const NAV_LINKS = [
  { href: '/',          label: 'Home' },
  { href: '/vehicles',  label: 'Vehicles' },
  { href: '/raffles',   label: 'Raffles' },
  { href: '/arena',     label: 'Arena' },
  { href: '/campaigns', label: 'Campaigns' },
  { href: '/events',    label: 'Events' },
  { href: '/trust',     label: 'Trust Center' },
];

export function Navbar() {
  const [open, setOpen]       = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setOpen(false); setUserMenu(false); }, [pathname]);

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
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300 backdrop-blur-md',
        scrolled
          ? 'bg-dark-900/95 border-b border-dark-500 shadow-lg'
          : 'bg-dark-900/60 border-b border-white/5',
      )}
      style={{ height: 'var(--nav-height)' }}
    >
      <div className="container-bys h-full flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand group-hover:scale-105 transition-transform flex-shrink-0">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col leading-none gap-0.5">
            <span className="text-[22px] font-black text-white tracking-tight">BYS<span className="text-brand-500">.</span></span>
            <span className="text-[9px] text-dark-200 tracking-[0.2em] uppercase font-medium">Build Your Success</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ href, label }) => (
            <Link key={href} href={href}
              className={cn('nav-link text-sm', pathname === href && 'text-white after:w-full')}>
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop right */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setUserMenu((v) => !v)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-dark-700 border border-dark-500 hover:border-brand-500/50 transition-all"
              >
                <div className="w-7 h-7 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-white text-sm font-medium max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className={cn('w-3.5 h-3.5 text-dark-300 transition-transform', userMenu && 'rotate-180')} />
              </button>

              {userMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-dark-800 border border-dark-500 rounded-xl shadow-card-hover overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 border-b border-dark-500">
                    <p className="text-white text-sm font-semibold truncate">{user.name}</p>
                    <p className="text-dark-300 text-xs truncate">{user.email}</p>
                  </div>
                  <Link href="/dashboard" className="flex items-center gap-2.5 px-4 py-2.5 text-dark-100 hover:text-white hover:bg-dark-700 text-sm transition-colors">
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  <Link href="/dashboard/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-dark-100 hover:text-white hover:bg-dark-700 text-sm transition-colors">
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  <div className="border-t border-dark-500">
                    <button onClick={logout} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-dark-100 hover:text-red-400 hover:bg-red-500/10 text-sm transition-colors">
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

        {/* Mobile hamburger — hidden when MobileNav is present (md:hidden means it only shows below md) */}
        <button className="md:hidden p-2 rounded-lg text-dark-100 hover:text-white hover:bg-dark-700 transition-colors"
          onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-dark-900/98 backdrop-blur-md border-b border-dark-500 animate-fade-in">
          <nav className="container-bys py-4 flex flex-col gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link key={href} href={href}
                className={cn('px-4 py-3 rounded-xl text-dark-100 hover:text-white hover:bg-dark-700 font-medium transition-colors', pathname === href && 'text-white bg-dark-700')}>
                {label}
              </Link>
            ))}
            <div className="pt-3 border-t border-dark-500 mt-2 flex flex-col gap-2">
              {user ? (
                <>
                  <Link href="/dashboard" className="btn-secondary text-sm text-center">Dashboard</Link>
                  <button onClick={logout} className="btn-ghost text-sm text-center text-red-400">Sign Out</button>
                </>
              ) : (
                <>
                  <Link href="/auth/login" className="btn-secondary text-sm text-center">Sign In</Link>
                  <Link href="/auth/register" className="btn-primary text-sm text-center">Get Started</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
