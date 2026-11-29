'use client';
import { useEffect, useState } from 'react';
import { Car, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { adminApi, type AdminVehicle } from '@/lib/auth/admin-api';

const CONDITION_STYLE: Record<string, string> = {
  NEW:       'bg-emerald-50 text-emerald-700 ring-emerald-200',
  USED:      'bg-amber-50 text-amber-700 ring-amber-200',
  CERTIFIED: 'bg-blue-50 text-blue-700 ring-blue-200',
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<AdminVehicle[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  async function load() {
    setLoading(true);
    try { setVehicles(await adminApi.listVehicles()); }
    catch { setError('Failed to load vehicles'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(v: AdminVehicle) {
    if (!confirm(`Delete ${v.year} ${v.make} ${v.model}?`)) return;
    try { await adminApi.deleteVehicle(v.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function handleToggleActive(v: AdminVehicle) {
    try { await adminApi.updateVehicle(v.id, { isActive: !v.isActive }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicles</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage prize vehicle inventory</p>
        </div>
        <button
          onClick={() => {
            const make = prompt('Make:'); if (!make) return;
            const model = prompt('Model:'); if (!model) return;
            const year = Number(prompt('Year:')); if (!year) return;
            const trim = prompt('Trim:') ?? '';
            const priceCents = Number(prompt('Price (cents):'));
            const description = prompt('Description:') ?? '';
            adminApi.createVehicle({ make, model, year, trim, condition: 'NEW', priceCents, description })
              .then(() => load()).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed'));
          }}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Vehicle
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : vehicles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Car className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No vehicles yet</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Vehicle</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Condition</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Price</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{v.year} {v.make} {v.model}</p>
                    <p className="text-slate-400 text-xs">{v.trim}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ${CONDITION_STYLE[v.condition] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                      {v.condition}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-900">${(v.priceCents / 100).toLocaleString()}</td>
                  <td className="px-5 py-4">
                    <button onClick={() => handleToggleActive(v)}>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 cursor-pointer ${
                        v.isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-slate-100 text-slate-500 ring-slate-200'
                      }`}>{v.isActive ? 'Active' : 'Inactive'}</span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3 justify-end">
                      <button onClick={() => {
                        const desc = prompt('New description:', v.description);
                        if (desc) adminApi.updateVehicle(v.id, { description: desc }).then(() => load());
                      }} className="text-slate-400 hover:text-indigo-600 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(v)} className="text-slate-400 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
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
