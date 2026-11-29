'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Users, ShoppingBag, Car, Megaphone,
  AlertTriangle, ScrollText, LogOut, Shield, Radio, ChevronRight,
  Settings, Tag, BookOpen,
} from 'lucide-react';
import { Loader2 } from 'lucide-react';

const NAV = [
  { href: '/admin',           icon: LayoutDashboard, label: 'Overview',    exact: true },
  { href: '/admin/users',     icon: Users,           label: 'Users' },
  { href: '/admin/orders',    icon: ShoppingBag,     label: 'Orders' },
  { href: '/admin/raffles',   icon: Tag,             label: 'Raffles' },
  { href: '/admin/vehicles',  icon: Car,             label: 'Vehicles' },
  { href: '/admin/campaigns', icon: Megaphone,       label: 'Campaigns' },
  { href: '/admin/fraud',     icon: AlertTriangle,   label: 'Fraud Queue' },
  { href: '/admin/arena',     icon: Radio,           label: 'Draw Arena' },
  { href: '/admin/audit',     icon: ScrollText,      label: 'Audit Log' },
  { href: '/admin/settings',  icon: Settings,        label: 'Settings' },
  { href: '/admin/help',      icon: BookOpen,        label: 'Help' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) router.replace('/dashboard');
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex" style={{ paddingTop: 'var(--nav-height)' }}>
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 bg-white border-r border-slate-200 flex-col fixed top-[var(--nav-height)] bottom-0">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Admin Console</p>
              <p className="text-xs text-slate-400 truncate max-w-[140px]">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">Management</p>
          {NAV.map(({ href, icon: Icon, label, exact }) => {
            const isActive = exact ? pathname === href : pathname.startsWith(href) && !(exact === undefined && href === '/admin' && pathname !== '/admin');
            const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}>
                <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                <span className="flex-1">{label}</span>
                {active && <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-slate-100">
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-0">
        {/* Mobile nav */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {NAV.map(({ href, label }) => {
              const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
              return (
                <Link key={href} href={href} className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}>
                  {label}
                </Link>
              );
            })}
          </div>
        </div>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
