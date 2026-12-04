'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Menu, X, Ticket, LayoutDashboard, LogOut, LogIn, User, ChevronDown,
  Home, Car, Trophy, Tv2, Megaphone, CalendarDays, ShieldCheck, Settings,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const NAV_LINKS = [
  { href: '/',          label: 'Home',         icon: Home },
  { href: '/raffles',   label: 'Raffles',       icon: Ticket },
  { href: '/vehicles',  label: 'Vehicles',      icon: Car },
  { href: '/arena',     label: 'Live Arena',    icon: Tv2 },
  { href: '/campaigns', label: 'Campaigns',     icon: Megaphone },
  { href: '/events',    label: 'Events',        icon: CalendarDays },
  { href: '/trust',     label: 'Trust Center',  icon: ShieldCheck },
];

export function Navbar() {
  const [open,      setOpen]      = useState(false);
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

  // Close everything on route change
  useEffect(() => { setOpen(false); setUserMenu(false); }, [pathname]);

  // Close desktop user dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenu(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          scrolled
            ? 'bg-[#0a0a0a] border-b border-[#2d2d2d] shadow-lg'
            : 'bg-[#0a0a0a]/80 backdrop-blur-md border-b border-white/5',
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
              <span className="text-[22px] font-black text-white tracking-tight">
                BYS<span className="text-brand-500">.</span>
              </span>
              <span className="text-[9px] text-[#888] tracking-[0.2em] uppercase font-medium">
                Build Your Success
              </span>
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

          {/* Desktop right — user menu */}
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
                  <span className="text-white text-sm font-medium max-w-[100px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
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
                    {(user.role === 'ADMIN' || user.role === 'SUB_ADMIN') && (
                      <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 text-sm transition-colors">
                        <Settings className="w-4 h-4" /> Admin Console
                      </Link>
                    )}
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

          {/* Mobile hamburger */}
          <button
            className="md:hidden w-10 h-10 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] flex items-center justify-center text-white transition-colors active:bg-[#2d2d2d]"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* ── Mobile full-screen menu ── */}
      {open && (
        <>
          {/* Solid backdrop — no transparency */}
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          {/* Menu panel — solid, slides down from top */}
          <div
            className="fixed top-[var(--nav-height)] left-0 right-0 z-40 md:hidden"
            style={{
              animation: 'mobileMenuDown 0.25s ease-out forwards',
              maxHeight: 'calc(100dvh - var(--nav-height))',
              overflowY: 'auto',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {/* Fully solid dark panel — no blur, no transparency */}
            <div className="bg-[#111111] border-b border-[#2d2d2d] shadow-[0_8px_32px_rgba(0,0,0,0.8)]">

              {/* User profile strip — shown when logged in */}
              {user && (
                <div className="px-4 pt-4 pb-3 border-b border-[#2d2d2d] bg-[#141414]">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-2xl bg-brand-gradient flex items-center justify-center text-white font-black text-xl flex-shrink-0 shadow-brand">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-bold text-base truncate">{user.name}</p>
                      <p className="text-[#666] text-xs truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/dashboard"
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#f97316]/15 border border-[#f97316]/25 text-[#f97316] text-sm font-semibold">
                      <LayoutDashboard className="w-4 h-4" /> Dashboard
                    </Link>
                    <Link href="/dashboard/profile"
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1e1e1e] border border-[#2d2d2d] text-white text-sm font-semibold">
                      <User className="w-4 h-4 text-[#888]" /> Profile
                    </Link>
                  </div>
                </div>
              )}

              {/* Nav links — large tap targets */}
              <nav className="px-3 py-3">
                {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                  const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        'flex items-center gap-4 px-4 py-4 rounded-2xl mb-1 transition-colors',
                        isActive
                          ? 'bg-[#f97316]/15 text-[#f97316]'
                          : 'text-white hover:bg-[#1a1a1a] active:bg-[#222]',
                      )}
                    >
                      <div className={cn(
                        'w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0',
                        isActive ? 'bg-[#f97316]/20' : 'bg-[#1a1a1a]',
                      )}>
                        <Icon className={cn('w-5 h-5', isActive ? 'text-[#f97316]' : 'text-[#888]')} />
                      </div>
                      <span className={cn('font-semibold text-base', isActive ? 'text-[#f97316]' : 'text-white')}>
                        {label}
                      </span>
                      {isActive && (
                        <span className="ml-auto w-2 h-2 rounded-full bg-[#f97316]" />
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* Auth actions */}
              <div className="px-4 pb-6 pt-3 border-t border-[#2d2d2d] space-y-2.5">
                {user ? (
                  <>
                    {(user.role === 'ADMIN' || user.role === 'SUB_ADMIN') && (
                      <Link
                        href="/admin"
                        className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-semibold text-sm"
                      >
                        <Settings className="w-4 h-4" />
                        <span className="flex-1">Admin Console</span>
                        <ChevronDown className="w-4 h-4 -rotate-90 opacity-50" />
                      </Link>
                    )}
                    <button
                      onClick={() => { logout(); setOpen(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-semibold text-sm active:scale-[0.98] transition-transform"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="flex-1">Sign Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-[#555] text-xs text-center pb-1">Join 180,000+ members</p>
                    <Link href="/auth/register"
                      className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl bg-gradient-to-r from-[#ea6c0a] to-[#f97316] text-white font-black text-base shadow-[0_4px_20px_rgba(249,115,22,0.4)] active:scale-[0.98] transition-transform">
                      Get Started — Free
                    </Link>
                    <Link href="/auth/login"
                      className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-[#1a1a1a] border border-[#2d2d2d] text-white font-semibold text-sm active:scale-[0.98] transition-transform">
                      <LogIn className="w-4 h-4 text-[#888]" /> Sign In
                    </Link>
                  </>
                )}
              </div>

            </div>
          </div>
        </>
      )}
    </>
  );
}
