'use client';
import { useEffect, useState } from 'react';
import { Car, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { adminApi, type AdminVehicle } from '@/lib/auth/admin-api';
import { Badge } from '@/components/ui/Badge';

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
        <h1 className="text-3xl font-black text-white">Vehicles</h1>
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
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> Add Vehicle
        </button>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
      ) : vehicles.length === 0 ? (
        <div className="card p-12 text-center">
          <Car className="w-12 h-12 text-dark-400 mx-auto mb-4" />
          <p className="text-white font-bold">No vehicles yet</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-500 text-dark-200 text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Vehicle</th>
                  <th className="text-left px-5 py-3">Condition</th>
                  <th className="text-left px-5 py-3">Price</th>
                  <th className="text-left px-5 py-3">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id} className="border-b border-dark-600 last:border-0 hover:bg-dark-700/50">
                    <td className="px-5 py-4">
                      <p className="text-white font-medium">{v.year} {v.make} {v.model}</p>
                      <p className="text-dark-300 text-xs">{v.trim}</p>
                    </td>
                    <td className="px-5 py-4"><Badge label={v.condition} variant="blue" /></td>
                    <td className="px-5 py-4 text-white font-semibold">${(v.priceCents / 100).toLocaleString()}</td>
                    <td className="px-5 py-4">
                      <button onClick={() => handleToggleActive(v)} className="text-xs">
                        <Badge label={v.isActive ? 'Active' : 'Inactive'} variant={v.isActive ? 'green' : 'gray'} />
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-3">
                        <button onClick={() => {
                          const desc = prompt('New description:', v.description);
                          if (desc) adminApi.updateVehicle(v.id, { description: desc }).then(() => load());
                        }} className="text-brand-400 hover:text-brand-300">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(v)} className="text-red-400 hover:text-red-300">
                          <Trash2 className="w-3.5 h-3.5" />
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
