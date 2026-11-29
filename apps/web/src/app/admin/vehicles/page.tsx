'use client';
import { useEffect, useState } from 'react';
import { Car, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { adminApi, type AdminVehicle } from '@/lib/auth/admin-api';
import Modal from '@/components/ui/Modal';
import ImageUpload from '@/components/ui/ImageUpload';

const CONDITION_STYLE: Record<string, string> = {
  NEW:       'bg-emerald-50 text-emerald-700 ring-emerald-200',
  USED:      'bg-amber-50 text-amber-700 ring-amber-200',
  CERTIFIED: 'bg-blue-50 text-blue-700 ring-blue-200',
};

const EMPTY_FORM = { make: '', model: '', year: new Date().getFullYear(), trim: '', condition: 'NEW', priceCents: 0, description: '', imageUrl: '' };
type VehicleForm = typeof EMPTY_FORM;

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<AdminVehicle[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);
  const [modal, setModal]       = useState<{ open: boolean; editing: AdminVehicle | null }>({ open: false, editing: null });
  const [form, setForm]         = useState<VehicleForm>(EMPTY_FORM);

  async function load() {
    setLoading(true);
    try { setVehicles(await adminApi.listVehicles()); }
    catch { setError('Failed to load vehicles'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setForm(EMPTY_FORM); setModal({ open: true, editing: null }); }
  function openEdit(v: AdminVehicle) {
    setForm({ make: v.make, model: v.model, year: v.year, trim: v.trim, condition: v.condition, priceCents: v.priceCents, description: v.description, imageUrl: v.imageUrls?.[0] ?? '' });
    setModal({ open: true, editing: v });
  }
  function closeModal() { setModal({ open: false, editing: null }); setError(''); }

  function field(key: keyof VehicleForm) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const val = (key === 'year' || key === 'priceCents') ? Number(e.target.value) : e.target.value;
      setForm((f) => ({ ...f, [key]: val }));
    };
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.editing) await adminApi.updateVehicle(modal.editing.id, { ...form, imageUrls: form.imageUrl ? [form.imageUrl] : [] });
      else await adminApi.createVehicle({ ...form, imageUrls: form.imageUrl ? [form.imageUrl] : [] });
      closeModal();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(v: AdminVehicle) {
    if (!confirm(`Delete ${v.year} ${v.make} ${v.model}?`)) return;
    try { await adminApi.deleteVehicle(v.id); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function handleToggleActive(v: AdminVehicle) {
    try { await adminApi.updateVehicle(v.id, { isActive: !v.isActive }); await load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
  }

  const inputCls = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicles</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage prize vehicle inventory</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Vehicle
        </button>
      </div>

      {error && !modal.open && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
      )}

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
                  <td className="px-5 py-4 font-semibold text-slate-900">₱{(v.priceCents / 100).toLocaleString('en-PH')}</td>
                  <td className="px-5 py-4">
                    <button onClick={() => handleToggleActive(v)}>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 cursor-pointer ${
                        v.isActive ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-200'
                      }`}>{v.isActive ? 'Active' : 'Inactive'}</span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3 justify-end">
                      <button onClick={() => openEdit(v)} className="text-slate-400 hover:text-indigo-600 transition-colors">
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

      {/* Create / Edit Modal */}
      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit Vehicle' : 'Add Vehicle'}>
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-3 py-2">{error}</div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Make <span className="text-red-500">*</span></label>
              <input required value={form.make} onChange={field('make')} placeholder="Toyota" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Model <span className="text-red-500">*</span></label>
              <input required value={form.model} onChange={field('model')} placeholder="Camry" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Year <span className="text-red-500">*</span></label>
              <input required type="number" min={1900} max={2100} value={form.year} onChange={field('year')} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Trim</label>
              <input value={form.trim} onChange={field('trim')} placeholder="XSE V6" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Condition</label>
              <select value={form.condition} onChange={field('condition')} className={inputCls}>
                <option value="NEW">New</option>
                <option value="USED">Used</option>
                <option value="CERTIFIED">Certified Pre-Owned</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Price (PHP) <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">₱</span>
                <input
                  required type="number" min={0} step={0.01}
                  value={form.priceCents / 100}
                  onChange={(e) => setForm((f) => ({ ...f, priceCents: Math.round(Number(e.target.value) * 100) }))}
                  placeholder="0.00"
                  className={`${inputCls} pl-7`}
                />
              </div>
            </div>
            <div className="col-span-2">
              <ImageUpload
                folder="vehicles"
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                label="Vehicle Image"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                value={form.description} onChange={field('description')} rows={3}
                placeholder="Vehicle details, features..."
                className={`${inputCls} resize-none`}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {modal.editing ? 'Save Changes' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
