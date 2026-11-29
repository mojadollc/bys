'use client';
import { useEffect, useState } from 'react';
import { Search, Shield, Ban, Loader2, RefreshCw, Users } from 'lucide-react';
import { adminApi, type AdminUser } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

export default function AdminUsersPage() {
  const [users, setUsers]     = useState<AdminUser[]>([]);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing]   = useState<string | null>(null);
  const [error, setError]     = useState('');

  async function load(q?: string) {
    setLoading(true);
    try { setUsers(await adminApi.listUsers(q)); }
    catch { setError('Failed to load users'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleRoleToggle(u: AdminUser) {
    if (!confirm(`Change ${u.name} to ${u.role === 'ADMIN' ? 'USER' : 'ADMIN'}?`)) return;
    setActing(u.id); setError('');
    try { await adminApi.changeRole(u.id, u.role === 'ADMIN' ? 'USER' : 'ADMIN'); await load(search || undefined); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(null); }
  }

  async function handleBan(u: AdminUser) {
    if (!confirm(`Revoke all sessions for ${u.name}?`)) return;
    setActing(u.id); setError('');
    try { await adminApi.banUser(u.id); await load(search || undefined); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setActing(null); }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage platform members and roles</p>
        </div>
        <button onClick={() => load(search || undefined)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(search || undefined)}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : users.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No users found</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Points</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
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
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${
                      u.role === 'ADMIN'
                        ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                        : 'bg-slate-100 text-slate-600 ring-slate-200'
                    }`}>{u.role}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-violet-700 font-semibold">{u.rewardPoints}</span>
                  </td>
                  <td className="px-5 py-4 text-slate-500 text-xs">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3 justify-end">
                      <button onClick={() => handleRoleToggle(u)} disabled={acting === u.id}
                        className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-medium disabled:opacity-40">
                        <Shield className="w-3.5 h-3.5" />
                        {u.role === 'ADMIN' ? 'Demote' : 'Promote'}
                      </button>
                      <button onClick={() => handleBan(u)} disabled={acting === u.id}
                        className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-40">
                        <Ban className="w-3.5 h-3.5" /> Ban
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
