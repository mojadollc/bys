'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  Tag, Plus, Pencil, Trash2, Loader2, RefreshCw,
  ToggleLeft, ToggleRight, X, Save, Percent, PhilippinePeso,
} from 'lucide-react';
import { adminApi, type DiscountRule, type AdminRaffle } from '@/lib/auth/admin-api';

// ── Form Modal ────────────────────────────────────────────────────────────────

function DiscountModal({
  initial,
  raffles,
  onClose,
  onSaved,
}: {
  initial?: DiscountRule;
  raffles: AdminRaffle[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    raffleId:      initial?.raffleId      ?? '',
    minTickets:    initial?.minTickets    ?? 2,
    discountType:  initial?.discountType  ?? 'FIXED' as 'FIXED' | 'PERCENT',
    discountValue: initial?.discountValue != null ? Number(initial.discountValue) : 0,
    label:         initial?.label         ?? '',
    isActive:      initial?.isActive      ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  function set<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    if (!form.discountValue || isNaN(form.discountValue) || form.discountValue <= 0) { setError('Discount value must be greater than 0'); return; }
    if (form.discountType === 'PERCENT' && form.discountValue > 100) { setError('Percentage cannot exceed 100'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await adminApi.updateDiscount(initial!.id, {
          raffleId:      form.raffleId || null,
          minTickets:    form.minTickets,
          discountType:  form.discountType,
          discountValue: Number(form.discountValue),
          label:         form.label,
          isActive:      form.isActive,
        } as Partial<DiscountRule>);
      } else {
        await adminApi.createDiscount({
          raffleId:      form.raffleId || null,
          minTickets:    form.minTickets,
          discountType:  form.discountType,
          discountValue: Number(form.discountValue),
          label:         form.label,
          isActive:      form.isActive,
        } as Omit<DiscountRule, 'id' | 'createdAt' | 'updatedAt' | 'raffle'>);
      }
      onSaved();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  const inputCls = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              {isEdit ? 'Edit Discount Rule' : 'New Discount Rule'}
            </h2>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

            {/* Label */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Label <span className="text-slate-400 font-normal">(shown to customers)</span></label>
              <input
                className={inputCls}
                placeholder="e.g. Buy 3 Save ₱50"
                value={form.label}
                onChange={(e) => set('label', e.target.value)}
              />
            </div>

            {/* Raffle scope */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Apply to</label>
              <select
                className={inputCls}
                value={form.raffleId}
                onChange={(e) => set('raffleId', e.target.value)}
              >
                <option value="">All raffles</option>
                {raffles.map((r) => (
                  <option key={r.id} value={r.id}>{r.title}</option>
                ))}
              </select>
            </div>

            {/* Min tickets */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Minimum tickets in cart</label>
              <input
                type="number"
                min={2}
                className={inputCls}
                value={form.minTickets}
                onChange={(e) => set('minTickets', Math.max(2, parseInt(e.target.value) || 2))}
              />
              <p className="text-xs text-slate-400 mt-1">Discount applies when customer buys this many or more tickets at once.</p>
            </div>

            {/* Discount type + value */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Discount</label>
              <div className="flex gap-2">
                <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => set('discountType', 'FIXED')}
                    className={`flex items-center gap-1.5 px-3 py-2 transition-colors ${form.discountType === 'FIXED' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                  >
                    <PhilippinePeso className="w-3.5 h-3.5" /> Fixed ₱
                  </button>
                  <button
                    type="button"
                    onClick={() => set('discountType', 'PERCENT')}
                    className={`flex items-center gap-1.5 px-3 py-2 transition-colors ${form.discountType === 'PERCENT' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Percent className="w-3.5 h-3.5" /> Percent %
                  </button>
                </div>
                <input
                  type="number"
                  min={0.01}
                  step={form.discountType === 'PERCENT' ? 0.1 : 1}
                  max={form.discountType === 'PERCENT' ? 100 : undefined}
                  className={`${inputCls} flex-1`}
                  value={form.discountValue || ''}
                  onChange={(e) => set('discountValue', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {form.discountType === 'FIXED'
                  ? `₱${(Number(form.discountValue) || 0).toFixed(2)} off the total when buying ${form.minTickets}+ tickets`
                  : `${form.discountValue || 0}% off the subtotal when buying ${form.minTickets}+ tickets`}
              </p>
            </div>

            {/* Active toggle */}
            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium text-slate-800">Active</p>
                <p className="text-xs text-slate-400">Inactive rules are saved but not applied at checkout</p>
              </div>
              <button
                type="button"
                onClick={() => set('isActive', !form.isActive)}
                className={`transition-colors ${form.isActive ? 'text-indigo-600' : 'text-slate-300'}`}
              >
                {form.isActive
                  ? <ToggleRight className="w-8 h-8" />
                  : <ToggleLeft className="w-8 h-8" />}
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
              Cancel
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-40"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? 'Save Changes' : 'Create Rule'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DiscountsPage() {
  const [rules, setRules]       = useState<DiscountRule[]>([]);
  const [raffles, setRaffles]   = useState<AdminRaffle[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [showAdd, setShowAdd]   = useState(false);
  const [editing, setEditing]   = useState<DiscountRule | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, rf] = await Promise.all([adminApi.listDiscounts(), adminApi.listRaffles()]);
      setRules(r);
      setRaffles(rf);
    } catch { setError('Failed to load discount rules'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(rule: DiscountRule) {
    setToggling(rule.id);
    try { await adminApi.updateDiscount(rule.id, { isActive: !rule.isActive } as Partial<DiscountRule>); await load(); }
    catch { setError('Failed to update'); }
    finally { setToggling(null); }
  }

  async function deleteRule(rule: DiscountRule) {
    if (!confirm(`Delete "${rule.label || 'this rule'}"?`)) return;
    setDeleting(rule.id);
    try { await adminApi.deleteDiscount(rule.id); await load(); }
    catch { setError('Failed to delete'); }
    finally { setDeleting(null); }
  }

  function fmtDiscount(rule: DiscountRule) {
    return rule.discountType === 'FIXED'
      ? `₱${Number(rule.discountValue).toLocaleString('en-PH', { minimumFractionDigits: 2 })} off`
      : `${rule.discountValue}% off`;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Multi-Ticket Discounts</h1>
          <p className="text-sm text-slate-500 mt-0.5">Reward customers who buy multiple tickets — fixed ₱ or percentage off</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Rule
          </button>
        </div>
      </div>

      {/* How it works */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-5 py-4 text-sm text-indigo-800 space-y-1">
        <p className="font-semibold">How it works</p>
        <ul className="text-xs text-indigo-700 space-y-0.5 list-disc list-inside">
          <li>Rules trigger when a customer adds the minimum number of tickets to their cart in a single order.</li>
          <li>If multiple rules match, the most specific (raffle-specific) and highest threshold wins.</li>
          <li>Fixed ₱ discount is subtracted from the subtotal before payment fees are calculated.</li>
          <li>Percentage discount is applied to the subtotal (e.g. 10% off ₱500 = ₱50 off).</li>
        </ul>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="w-7 h-7 text-indigo-600 animate-spin" /></div>
      ) : rules.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Tag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">No discount rules yet</p>
          <p className="text-slate-400 text-xs mt-1">Click "Add Rule" to create your first multi-ticket discount</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Label</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Applies to</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Min tickets</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Discount</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{rule.label || <span className="text-slate-400 italic">No label</span>}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {rule.raffle ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-violet-50 text-violet-700 ring-1 ring-violet-200">
                        {rule.raffle.title}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                        All raffles
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-semibold text-slate-800">{rule.minTickets}+</span>
                    <span className="text-slate-400 text-xs ml-1">tickets</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-bold ${
                      rule.discountType === 'FIXED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}>
                      {rule.discountType === 'FIXED'
                        ? <PhilippinePeso className="w-3.5 h-3.5" />
                        : <Percent className="w-3.5 h-3.5" />}
                      {fmtDiscount(rule)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => toggleActive(rule)}
                      disabled={toggling === rule.id}
                      className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                        rule.isActive ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {toggling === rule.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : rule.isActive
                          ? <ToggleRight className="w-5 h-5" />
                          : <ToggleLeft className="w-5 h-5" />}
                      {rule.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => setEditing(rule)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteRule(rule)}
                        disabled={deleting === rule.id}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40"
                        title="Delete"
                      >
                        {deleting === rule.id
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <DiscountModal raffles={raffles} onClose={() => setShowAdd(false)} onSaved={load} />
      )}
      {editing && (
        <DiscountModal initial={editing} raffles={raffles} onClose={() => setEditing(null)} onSaved={load} />
      )}
    </div>
  );
}
