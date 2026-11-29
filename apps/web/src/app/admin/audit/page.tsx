'use client';
import { useEffect, useState } from 'react';
import { ScrollText, Loader2, RefreshCw } from 'lucide-react';
import { adminApi, type AuditEntry } from '@/lib/auth/admin-api';
import { formatDate } from '@/lib/utils';

export default function AdminAuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { setEntries(await adminApi.getAudit(100)); }
    catch { /* silent */ }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-white">Audit Log</h1>
          <p className="text-dark-100">Immutable record of all admin actions.</p>
        </div>
        <button onClick={load} className="text-dark-300 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : entries.length === 0 ? (
        <div className="card p-12 text-center">
          <ScrollText className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <p className="text-white font-bold">No audit entries yet</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">When</th>
                  <th className="text-left px-5 py-3">Admin</th>
                  <th className="text-left px-5 py-3">Action</th>
                  <th className="text-left px-5 py-3">Target</th>
                  <th className="text-left px-5 py-3">IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50">
                    <td className="px-5 py-3 text-dark-100 whitespace-nowrap">{formatDate(e.createdAt)}</td>
                    <td className="px-5 py-3">
                      <p className="text-white text-xs">{e.admin?.name ?? e.adminId}</p>
                      <p className="text-dark-300 text-xs">{e.admin?.email}</p>
                    </td>
                    <td className="px-5 py-3 font-mono text-brand-400 text-xs">{e.action}</td>
                    <td className="px-5 py-3 text-dark-100 text-xs">
                      <span className="text-white">{e.targetType}</span> · {e.targetId.slice(0, 8)}…
                    </td>
                    <td className="px-5 py-3 text-dark-300 text-xs font-mono">{e.ipAddress ?? '—'}</td>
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
