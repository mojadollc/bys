'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, ShoppingBag, Car, Megaphone,
  AlertTriangle, ScrollText, LogOut, ChevronRight, Shield, Radio,
} from 'lucide-react';
import { Loader2 } from 'lucide-react';

const NAV = [
  { href: '/admin',           icon: LayoutDashboard, label: 'Overview',   exact: true },
  { href: '/admin/users',     icon: Users,           label: 'Users' },
  { href: '/admin/orders',    icon: ShoppingBag,     label: 'Orders' },
  { href: '/admin/vehicles',  icon: Car,             label: 'Vehicles' },
  { href: '/admin/campaigns', icon: Megaphone,       label: 'Campaigns' },
  { href: '/admin/fraud',     icon: AlertTriangle,   label: 'Fraud Queue' },
  { href: '/admin/arena',     icon: Radio,           label: 'Draw Arena' },
  { href: '/admin/audit',     icon: ScrollText,      label: 'Audit Log' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 flex pt-[var(--nav-height)]">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-60 flex-shrink-0 bg-dark-800 border-r border-dark-500 flex-col">
        <div className="p-4 border-b border-dark-500">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand-500" />
            <span className="text-white font-bold text-sm">Admin Portal</span>
          </div>
          <p className="text-dark-300 text-xs mt-1 truncate">{user.email}</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map(({ href, icon: Icon, label, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href) && href !== '/admin';
            const isExactAdmin = href === '/admin' && pathname === '/admin';
            const isActive = isExactAdmin || (!exact && pathname.startsWith(href));
            return (
              <Link key={href} href={href} className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                isActive
                  ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                  : 'text-dark-100 hover:text-white hover:bg-dark-700',
              )}>
                <Icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-brand-500' : 'text-dark-300 group-hover:text-white')} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight className="w-3 h-3 text-brand-500" />}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-dark-500">
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-dark-100 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 overflow-auto">
        {/* Mobile strip */}
        <div className="lg:hidden bg-dark-800 border-b border-dark-500 px-4 py-2 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} className="px-3 py-1.5 rounded-lg bg-dark-700 text-dark-100 hover:text-white text-xs font-medium whitespace-nowrap">
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div className="p-6 lg:p-8 max-w-6xl">{children}</div>
      </div>
    </div>
  );
}
