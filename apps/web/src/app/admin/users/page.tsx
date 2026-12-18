'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  Search, Shield, Ban, Loader2, RefreshCw, Users, X,
  MapPin, Ticket, ShoppingCart, Star, AlertTriangle,
  CheckCircle2, XCircle, Clock, ExternalLink, UserCheck, Phone, Mail,
  Globe, CreditCard, Gift, Trash2,
} from 'lucide-react';
import { adminApi, type AdminUser, type AdminUserDetail, type IpLocation } from '@/lib/auth/admin-api';
import { tokenStore, decodeJwt } from '@/lib/auth/tokens';
import { formatDate } from '@/lib/utils';

function fmt(cents: number) {
  return `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

const STATUS_COLOR: Record<string, string> = {
  PAID:      'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING:   'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED:    'bg-red-50 text-red-600 ring-red-200',
  REFUNDED:  'bg-blue-50 text-blue-700 ring-blue-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
  RESERVED:  'bg-amber-50 text-amber-700 ring-amber-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

function Badge({ label }: { label: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${STATUS_COLOR[label] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
      {label}
    </span>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
        <Icon className="w-4 h-4 text-indigo-500" />
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// ── User Detail Drawer ────────────────────────────────────────────────────────
function UserDrawer({ userId, onClose, onDeleted }: { userId: string; onClose: () => void; onDeleted?: () => void }) {
  const [user, setUser]         = useState<AdminUserDetail | null>(null);
  const [geo, setGeo]           = useState<{ ip: string | null; location: IpLocation | null } | null>(null);
  const [loading, setLoading]   = useState(true);
  const [acting, setActing]     = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      adminApi.getUser(userId),
      adminApi.getIpLocation(userId),
    ]).then(([u, g]) => { setUser(u); setGeo(g); })
      .catch(() => setError('Failed to load user details'))
      .finally(() => setLoading(false));
  }, [userId]);

  async function handleRoleToggle() {
    if (!user || !confirm(`Change ${user.name} to ${user.role === 'ADMIN' ? 'USER' : 'ADMIN'}?`)) return;
    setActing(true);
    try {
      await adminApi.changeRole(user.id, user.role === 'ADMIN' ? 'USER' : 'ADMIN');
      setUser((u) => u ? { ...u, role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' } : u);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(false); }
  }

  async function handleBan() {
    if (!user || !confirm(`Revoke all sessions for ${user.name}?`)) return;
    setActing(true);
    try { await adminApi.banUser(user.id); setError('Sessions revoked.'); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(false); }
  }

  async function handleDelete() {
    if (!user) return;
    const confirmed = confirm(`⚠️ Permanently delete "${user.name}"?\n\nThis will delete all their tickets, orders, and data. This cannot be undone.`);
    if (!confirmed) return;
    setActing(true);
    try {
      await adminApi.deleteUser(user.id);
      onDeleted?.();
      onClose();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(false); }
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <h2 className="text-base font-bold text-slate-900">User Details</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          </div>
        ) : error && !user ? (
          <div className="flex-1 flex items-center justify-center text-red-500 text-sm">{error}</div>
        ) : user ? (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">

            {error && <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{error}</p>}

            {/* ── Profile ── */}
            <Section title="Profile" icon={UserCheck}>
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-700 text-xl font-black flex-shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-slate-900">{user.name}</p>
                  <p className="text-slate-500 text-sm">{user.email}</p>
                  {user.phone && <p className="text-slate-500 text-sm flex items-center gap-1 mt-0.5"><Phone className="w-3 h-3" />{user.phone}</p>}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${user.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                      {user.role}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${user.isEmailVerified ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'}`}>
                      <Mail className="w-3 h-3" /> {user.isEmailVerified ? 'Email verified' : 'Email unverified'}
                    </span>
                    {user.phone && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 bg-emerald-50 text-emerald-700 ring-emerald-200">
                        <Phone className="w-3 h-3" /> Phone added
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 mt-1">
                <div className="bg-slate-50 rounded-lg px-3 py-2">
                  <p className="text-slate-400 mb-0.5">Joined</p>
                  <p className="text-slate-700 font-medium">{formatDate(user.createdAt)}</p>
                </div>
                <div className="bg-slate-50 rounded-lg px-3 py-2">
                  <p className="text-slate-400 mb-0.5">Referral Code</p>
                  <p className="text-slate-700 font-mono font-medium">{user.referralCode}</p>
                </div>
                {user.lastSeenAt && (
                  <div className="bg-slate-50 rounded-lg px-3 py-2 col-span-2">
                    <p className="text-slate-400 mb-0.5">Last Activity</p>
                    <p className="text-slate-700 font-medium">{formatDate(user.lastSeenAt)}</p>
                  </div>
                )}
              </div>
            </Section>

            {/* ── Stats ── */}
            <Section title="Activity Summary" icon={Star}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Tickets', value: user.totalTickets, color: 'text-indigo-600' },
                  { label: 'Total Spent', value: fmt(user.totalSpentCents), color: 'text-emerald-600' },
                  { label: 'Reward Points', value: user.rewardPoints, color: 'text-violet-600' },
                  { label: 'Referrals Made', value: user.referralsMade.length, color: 'text-amber-600' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                    <p className={`text-lg font-black ${color}`}>{value}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
              {/* Order breakdown */}
              {Object.keys(user.orderStats).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {Object.entries(user.orderStats).map(([status, { count }]) => (
                    <div key={status} className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5">
                      <Badge label={status} />
                      <span className="text-xs font-semibold text-slate-600">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {/* ── IP Location ── */}
            <Section title="IP & Location" icon={Globe}>
              {geo?.ip ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Last Known IP</p>
                      <p className="font-mono text-sm font-semibold text-slate-800">{geo.ip}</p>
                    </div>
                    {geo.location && (
                      <a
                        href={`https://www.google.com/maps?q=${geo.location.lat},${geo.location.lon}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5 transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" /> View on Map
                      </a>
                    )}
                  </div>
                  {geo.location ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { label: 'Country', value: geo.location.country },
                        { label: 'Region', value: geo.location.region },
                        { label: 'City', value: geo.location.city },
                        { label: 'ISP', value: geo.location.isp },
                        { label: 'Latitude', value: geo.location.lat?.toFixed(6) },
                        { label: 'Longitude', value: geo.location.lon?.toFixed(6) },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-white border border-slate-100 rounded-lg px-3 py-2">
                          <p className="text-slate-400 mb-0.5">{label}</p>
                          <p className="text-slate-700 font-medium font-mono">{value ?? '—'}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Could not resolve location for this IP.</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-3">No IP address recorded yet.</p>
              )}
            </Section>

            {/* ── Tickets ── */}
            <Section title={`Tickets (${user.tickets.length})`} icon={Ticket}>
              {user.tickets.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-3">No tickets purchased.</p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {user.tickets.map((t) => (
                    <div key={t.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-indigo-600 flex-shrink-0">#{t.ticketNumber}</span>
                        <span className="text-xs text-slate-600 truncate">{t.raffle?.title ?? '—'}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge label={t.status} />
                        <span className="text-xs text-slate-400">{formatDate(t.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {/* ── Active Slot Reservations ── */}
            {user.slotReservations.length > 0 && (
              <Section title={`Active Reservations (${user.slotReservations.length})`} icon={Clock}>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {user.slotReservations.map((r, i) => (
                    <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-amber-600 flex-shrink-0">Slot #{r.slotNumber}</span>
                        <span className="text-xs text-slate-600 truncate">{r.raffle?.title ?? '—'}</span>
                      </div>
                      <Badge label={r.state} />
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* ── Orders ── */}
            <Section title={`Orders (${user.orders.length})`} icon={ShoppingCart}>
              {user.orders.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-3">No orders.</p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {user.orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-700 truncate">{o.raffle?.title ?? '—'}</p>
                        <p className="text-xs text-slate-400">Slot #{o.slotNumber} · {formatDate(o.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-bold text-slate-700">{fmt(o.amountCents)}</span>
                        <Badge label={o.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {/* ── Referrals ── */}
            {user.referralsMade.length > 0 && (
              <Section title={`Referrals (${user.referralsMade.length})`} icon={Gift}>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {user.referralsMade.map((r) => (
                    <div key={r.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                      <div>
                        <p className="text-xs font-medium text-slate-700">{r.referred.name}</p>
                        <p className="text-xs text-slate-400">{r.referred.email}</p>
                      </div>
                      <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* ── Fraud Flags ── */}
            {user.fraudFlags.length > 0 && (
              <Section title={`Fraud Flags (${user.fraudFlags.length})`} icon={AlertTriangle}>
                <div className="space-y-1.5">
                  {user.fraudFlags.map((f) => (
                    <div key={f.id} className="flex items-start justify-between bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                      <p className="text-xs text-red-700">{f.reason}</p>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                        <Badge label={f.status} />
                        <span className="text-xs text-slate-400">{formatDate(f.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

          </div>
        ) : null}

        {/* Footer actions */}
        {user && (
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 flex-shrink-0 bg-slate-50">
            <div className="flex items-center gap-2">
              <button
                onClick={handleBan} disabled={acting}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-amber-600 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <Ban className="w-4 h-4" /> Revoke Sessions
              </button>
              {user.role !== 'ADMIN' && (
                <button
                  onClick={handleDelete} disabled={acting}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Delete User
                </button>
              )}
            </div>
            <button
              onClick={handleRoleToggle} disabled={acting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
              {user.role === 'ADMIN' ? 'Demote to User' : 'Promote to Admin'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminUsersPage() {
  const [users, setUsers]         = useState<AdminUser[]>([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const myRole = (() => {
    const token = tokenStore.getAccess();
    if (!token) return 'USER';
    const payload = decodeJwt(token);
    return (payload?.role as string) ?? 'USER';
  })();

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const all = await adminApi.listUsers(q);
      setUsers(myRole === 'ADMIN' ? all : all.filter((u) => u.role !== 'ADMIN'));
    }
    catch { setError('Failed to load users'); }
    finally { setLoading(false); }
  }, [myRole]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">Click any user to view full details</p>
        </div>
        <button onClick={() => load(search || undefined)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(search || undefined)}
        />
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : users.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No users found</p>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-2 lg:hidden">
            {users.map((u) => (
              <button key={u.id} onClick={() => setSelectedId(u.id)}
                className="w-full text-left bg-white border border-slate-200 rounded-2xl px-4 py-3.5 flex items-center gap-3 active:bg-slate-50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-black flex-shrink-0">
                  {u.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{u.name}</p>
                  <p className="text-slate-400 text-xs truncate">{u.email}</p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ring-1 ${
                    u.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-100 text-slate-600 ring-slate-200'
                  }`}>{u.role}</span>
                  <div className="flex items-center gap-1">
                    {u.isEmailVerified ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-amber-400" />}
                    <span className="text-xs text-violet-600 font-semibold">{u.rewardPoints}pts</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Verified</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Points</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((u) => (
                  <tr key={u.id} onClick={() => setSelectedId(u.id)} className="hover:bg-indigo-50/50 transition-colors cursor-pointer">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{u.name}</p>
                          <p className="text-slate-400 text-xs">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${u.role === 'ADMIN' ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{u.role}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        {u.isEmailVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-amber-400" />}
                        {u.phone ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-slate-300" />}
                      </div>
                    </td>
                    <td className="px-5 py-4"><span className="text-violet-700 font-semibold">{u.rewardPoints}</span></td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedId && (
        <UserDrawer userId={selectedId} onClose={() => setSelectedId(null)} onDeleted={() => load()} />
      )}
    </div>
  );
}
