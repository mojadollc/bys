'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Users, ShoppingBag, Car, Megaphone,
  AlertTriangle, ScrollText, LogOut, Shield, Radio,
  Settings, Tag, BookOpen, Menu, X, ChevronRight, CalendarDays, Trophy,
  UserCog, Percent, MessageCircle, CreditCard,
} from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';
import { AdminTour } from '@/components/tour/AdminTour';

// Permission key → nav href mapping (used to filter sub-admin nav)
const PERM_HREF: Record<string, string> = {
  users:         '/admin/users',
  orders:        '/admin/orders',
  discounts:     '/admin/discounts',
  raffles:       '/admin/raffles',
  vehicles:      '/admin/vehicles',
  campaigns:     '/admin/campaigns',
  events:        '/admin/events',
  winner_stories:'/admin/winner-stories',
  support:      '/admin/support',
  arena:         '/admin/arena',
  fraud:         '/admin/fraud',
  audit:         '/admin/audit',
  settings:      '/admin/settings',
};

// Always-visible hrefs (no permission needed)
const ALWAYS_VISIBLE = new Set(['/admin', '/admin/help']);

const NAV_GROUPS = [
  {
    label: 'Core',
    items: [
      { href: '/admin',              icon: LayoutDashboard, label: 'Overview' },
      { href: '/admin/users',        icon: Users,           label: 'Users' },
      { href: '/admin/orders',       icon: ShoppingBag,     label: 'Orders' },
      { href: '/admin/discounts',     icon: Percent,         label: 'Discounts' },
      { href: '/admin/sub-admins',   icon: UserCog,         label: 'Sub-Admins' },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/raffles',   icon: Tag,             label: 'Raffles' },
      { href: '/admin/vehicles',  icon: Car,             label: 'Vehicles' },
      { href: '/admin/campaigns', icon: Megaphone,       label: 'Campaigns' },
      { href: '/admin/events',    icon: CalendarDays,    label: 'Events' },
      { href: '/admin/winner-stories', icon: Trophy,     label: 'Winner Stories' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/arena',     icon: Radio,           label: 'Draw Arena' },
      { href: '/admin/payments',  icon: CreditCard,      label: 'Payments' },
      { href: '/admin/support',   icon: MessageCircle,   label: 'Support' },
      { href: '/admin/fraud',     icon: AlertTriangle,   label: 'Fraud Queue' },
      { href: '/admin/audit',     icon: ScrollText,      label: 'Audit Log' },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/settings',  icon: Settings,        label: 'Settings' },
      { href: '/admin/help',      icon: BookOpen,        label: 'Knowledge Base' },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

function isActive(href: string, pathname: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

function Sidebar({ pathname, user, logout, subAdminPerms, onClose }: {
  pathname: string;
  user: { name: string; email: string; role: string };
  logout: () => void;
  subAdminPerms: string[] | null;
  onClose?: () => void;
}) {
  // Filter nav for sub-admins
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(({ href }) => {
      if (user.role === 'ADMIN') return true;
      if (ALWAYS_VISIBLE.has(href)) return true;
      // Sub-admins: show only hrefs they have permission for
      const permKey = Object.entries(PERM_HREF).find(([, h]) => h === href)?.[0];
      return permKey ? subAdminPerms?.includes(permKey) : false;
    }),
  })).filter((g) => g.items.length > 0);
  return (
    <div className="flex flex-col h-full bg-gray-950 border-r border-gray-800">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center flex-shrink-0">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">BYS Admin</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-500 hover:text-white lg:hidden">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider px-3 mb-1.5">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map(({ href, icon: Icon, label }) => {
                const active = isActive(href, pathname);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-white' : 'text-gray-500 group-hover:text-gray-300'}`} />
                    <span className="flex-1">{label}</span>
                    {active && <ChevronRight className="w-3.5 h-3.5 text-indigo-300" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-gray-800 space-y-1">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-indigo-700 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [subAdminPerms, setSubAdminPerms] = useState<string[] | null>(null);

  useEffect(() => {
    if (!loading && (!user || (user.role !== 'ADMIN' && user.role !== 'SUB_ADMIN'))) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  // Load sub-admin permissions if needed
  useEffect(() => {
    if (user?.role === 'SUB_ADMIN') {
      adminApi.getMySubAdminPerms()
        .then((r) => setSubAdminPerms(r.permissions ?? []))
        .catch(() => setSubAdminPerms([]));
    }
  }, [user]);

  // Close mobile nav on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  if (loading || !user || (user.role !== 'ADMIN' && user.role !== 'SUB_ADMIN')) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
      </div>
    );
  }

  const currentPage = ALL_NAV.find((n) => isActive(n.href, pathname))?.label ?? 'Admin';

  return (
    <div className="min-h-screen bg-gray-900 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-shrink-0 flex-col fixed inset-y-0 left-0 z-30">
        <Sidebar pathname={pathname} user={user} logout={logout} subAdminPerms={subAdminPerms} />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 z-50">
            <Sidebar pathname={pathname} user={user} logout={logout} subAdminPerms={subAdminPerms} onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 lg:ml-60 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-gray-900/95 backdrop-blur border-b border-gray-800 px-4 lg:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-white">{currentPage}</h1>
          </div>
          <Link
            href="/"
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            ← Back to site
          </Link>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 xl:p-8 pb-safe">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
      <AdminTour />
    </div>
  );
}
