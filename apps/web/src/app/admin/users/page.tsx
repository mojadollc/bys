'use client';
import { useEffect, useState } from 'react';
import { Search, Shield, Ban, Loader2, RefreshCw } from 'lucide-react';
import { adminApi, type AdminUser } from '@/lib/auth/admin-api';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';

export default function AdminUsersPage() {
  const [users, setUsers]   = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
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
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white">Users</h1>
        <button onClick={() => load(search || undefined)} className="text-dark-300 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
        <input
          className="input pl-9 w-full max-w-sm"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(search || undefined)}
        />
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">User</th>
                  <th className="text-left px-5 py-3">Role</th>
                  <th className="text-left px-5 py-3">Points</th>
                  <th className="text-left px-5 py-3">Joined</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50">
                    <td className="px-5 py-4">
                      <p className="text-white font-medium">{u.name}</p>
                      <p className="text-dark-300 text-xs">{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge label={u.role} variant={u.role === 'ADMIN' ? 'orange' : 'gray'} />
                    </td>
                    <td className="px-5 py-4 text-purple-400 font-semibold">{u.rewardPoints}</td>
                    <td className="px-5 py-4 text-dark-100">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleRoleToggle(u)}
                          disabled={acting === u.id}
                          className="text-brand-400 hover:text-brand-300 text-xs flex items-center gap-1 disabled:opacity-50"
                        >
                          <Shield className="w-3 h-3" />
                          {u.role === 'ADMIN' ? 'Demote' : 'Promote'}
                        </button>
                        <button
                          onClick={() => handleBan(u)}
                          disabled={acting === u.id}
                          className="text-red-400 hover:text-red-300 text-xs flex items-center gap-1 disabled:opacity-50"
                        >
                          <Ban className="w-3 h-3" /> Ban
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
