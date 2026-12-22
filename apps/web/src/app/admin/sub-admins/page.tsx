'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  UserCog, Search, Plus, Trash2, Loader2, RefreshCw,
  CheckSquare, Square, Save, X, ChevronDown, ChevronUp,
} from 'lucide-react';
import { adminApi, type AdminUser, type SubAdminRecord } from '@/lib/auth/admin-api';
import { Tooltip } from '@/components/tour/Tooltip';

// ── Permission definitions ────────────────────────────────────────────────────

const PERMISSION_GROUPS = [
  {
    label: 'Core',
    items: [
      { key: 'users',   label: 'Users',   desc: 'View & manage user accounts' },
      { key: 'orders',  label: 'Orders',  desc: 'View orders & issue refunds' },
    ],
  },
  {
    label: 'Content',
    items: [
      { key: 'raffles',        label: 'Raffles',        desc: 'Create & manage raffles' },
      { key: 'vehicles',       label: 'Vehicles',       desc: 'Manage vehicle listings' },
      { key: 'campaigns',      label: 'Campaigns',      desc: 'Manage marketing campaigns' },
      { key: 'events',         label: 'Events',         desc: 'Manage site events' },
      { key: 'winner_stories', label: 'Winner Stories', desc: 'Manage winner stories' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { key: 'analytics', label: 'Analytics',  desc: 'View page view analytics' },
      { key: 'visitors',  label: 'Visitors',   desc: 'View visitor intelligence & leads' },
      { key: 'arena',     label: 'Draw Arena', desc: 'Run live draws & manage draw events' },
      { key: 'fraud',     label: 'Fraud Queue', desc: 'Review & resolve fraud flags' },
      { key: 'audit',     label: 'Audit Log',   desc: 'View audit trail' },
    ],
  },
  {
    label: 'System',
    items: [
      { key: 'settings', label: 'Settings', desc: 'Manage env vars & system config' },
    ],
  },
];

const ALL_KEYS = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key));

// ── Permission Checkbox Panel ─────────────────────────────────────────────────

function PermissionPanel({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (perms: string[]) => void;
}) {
  function toggle(key: string) {
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  }

  function toggleGroup(keys: string[]) {
    const allOn = keys.every((k) => selected.includes(k));
    if (allOn) onChange(selected.filter((k) => !keys.includes(k)));
    else onChange([...new Set([...selected, ...keys])]);
  }

  function toggleAll() {
    onChange(selected.length === ALL_KEYS.length ? [] : [...ALL_KEYS]);
  }

  return (
    <div className="space-y-4">
      {/* Select all */}
      <button
        type="button"
        onClick={toggleAll}
        className="flex items-center gap-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
      >
        {selected.length === ALL_KEYS.length
          ? <CheckSquare className="w-4 h-4" />
          : <Square className="w-4 h-4" />}
        {selected.length === ALL_KEYS.length ? 'Deselect all' : 'Select all'}
      </button>

      {PERMISSION_GROUPS.map((group) => {
        const groupKeys = group.items.map((i) => i.key);
        const allOn = groupKeys.every((k) => selected.includes(k));
        const someOn = groupKeys.some((k) => selected.includes(k));
        return (
          <div key={group.label} className="border border-slate-200 rounded-xl overflow-hidden">
            {/* Group header */}
            <button
              type="button"
              onClick={() => toggleGroup(groupKeys)}
              className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                {allOn
                  ? <CheckSquare className="w-4 h-4 text-indigo-600" />
                  : someOn
                    ? <CheckSquare className="w-4 h-4 text-indigo-300" />
                    : <Square className="w-4 h-4 text-slate-400" />}
                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">{group.label}</span>
              </div>
              <span className="text-xs text-slate-400">{groupKeys.filter((k) => selected.includes(k)).length}/{groupKeys.length}</span>
            </button>

            {/* Items */}
            <div className="divide-y divide-slate-100">
              {group.items.map(({ key, label, desc }) => (
                <label
                  key={key}
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-indigo-50/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={selected.includes(key)}
                    onChange={() => toggle(key)}
                  />
                  {selected.includes(key)
                    ? <CheckSquare className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    : <Square className="w-4 h-4 text-slate-300 flex-shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">{label}</p>
                    <p className="text-xs text-slate-400">{desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Modal Shell ──────────────────────────────────────────────────────────────
// Renders a centered modal that sits above the admin top bar (z-[9999])
// and locks body scroll while open.

function ModalShell({ title, onClose, footer, children }: {
  title: React.ReactNode;
  onClose: () => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', esc);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }}>
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />
      {/* Panel */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col"
        style={{ maxHeight: 'min(90vh, 700px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 min-h-0">
          {children}
        </div>
        {/* Footer — always visible */}
        <div className="flex-shrink-0 border-t border-slate-200 bg-slate-50 rounded-b-2xl px-6 py-4">
          {footer}
        </div>
      </div>
    </div>
  );
}

// ── Add Sub-Admin Modal ───────────────────────────────────────────────────────
function AddModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [search, setSearch]       = useState('');
  const [users, setUsers]         = useState<AdminUser[]>([]);
  const [selected, setSelected]   = useState<AdminUser | null>(null);
  const [perms, setPerms]         = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  async function doSearch() {
    if (!search.trim()) return;
    setSearching(true);
    try { setUsers(await adminApi.listUsers(search)); }
    catch { setError('Search failed'); }
    finally { setSearching(false); }
  }

  async function save() {
    if (!selected || perms.length === 0) return;
    setSaving(true);
    try {
      await adminApi.setSubAdmin(selected.id, perms);
      onSaved();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally { setSaving(false); }
  }

  return (
    <ModalShell
      title="Add Sub-Admin"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={!selected || perms.length === 0 || saving}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-40"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

        {/* User search */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Search User
            <Tooltip content="The user must already have a registered account on the platform. Search by their name or email address." placement="right" />
          </label>
          <div className="flex gap-2">
            <input
              className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 bg-white placeholder-slate-400"
              placeholder="Name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doSearch()}
            />
            <button
              onClick={doSearch}
              disabled={searching}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors disabled:opacity-50"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </div>

          {users.length > 0 && (
            <div className="mt-2 border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
              {users.filter((u) => u.role !== 'ADMIN').map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => { setSelected(u); setUsers([]); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-indigo-50 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{u.name}</p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div className="mt-2 flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2.5">
              <div className="w-7 h-7 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-800 text-xs font-bold flex-shrink-0">
                {selected.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-indigo-900 truncate">{selected.name}</p>
                <p className="text-xs text-indigo-600 truncate">{selected.email}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-indigo-400 hover:text-indigo-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Permissions */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Permissions <span className="text-slate-400 font-normal">({perms.length} selected)</span>
            <Tooltip content="Check the sections this sub-admin can access. They will only see these pages in their sidebar. Unchecked sections are completely hidden and blocked." placement="right" />
          </label>
          <PermissionPanel selected={perms} onChange={setPerms} />
        </div>
      </div>
    </ModalShell>
  );
}

// ── Edit Drawer ───────────────────────────────────────────────────────────────

function EditDrawer({
  record, onClose, onSaved,
}: {
  record: SubAdminRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [perms, setPerms]       = useState<string[]>(record.permissions);
  const [saving, setSaving]     = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError]       = useState('');

  async function save() {
    setSaving(true);
    try {
      await adminApi.setSubAdmin(record.userId, perms);
      onSaved();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally { setSaving(false); }
  }

  async function remove() {
    if (!confirm(`Remove all sub-admin access for ${record.user?.name}?`)) return;
    setRemoving(true);
    try {
      await adminApi.removeSubAdmin(record.userId);
      onSaved();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally { setRemoving(false); }
  }

  return (
    <ModalShell
      title={
        <div>
          <p className="text-base font-bold text-slate-900">{record.user?.name ?? 'Sub-Admin'}</p>
          <p className="text-xs text-slate-400 font-normal">{record.user?.email}</p>
        </div>
      }
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={remove}
            disabled={removing}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors disabled:opacity-50"
          >
            {removing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Remove Access
          </button>
          <button
            onClick={save}
            disabled={saving || perms.length === 0}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-40"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        <p className="text-xs font-semibold text-slate-600">
          Permissions <span className="text-slate-400 font-normal">({perms.length} selected)</span>
        </p>
        <PermissionPanel selected={perms} onChange={setPerms} />
      </div>
    </ModalShell>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SubAdminsPage() {
  const [records, setRecords]     = useState<SubAdminRecord[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [showAdd, setShowAdd]     = useState(false);
  const [editing, setEditing]     = useState<SubAdminRecord | null>(null);
  const [expanded, setExpanded]   = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRecords(await adminApi.listSubAdmins()); }
    catch { setError('Failed to load sub-admins'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const permLabel = (key: string) =>
    PERMISSION_GROUPS.flatMap((g) => g.items).find((i) => i.key === key)?.label ?? key;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sub-Admins</h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            Grant limited admin access with specific permissions
            <Tooltip
              title="What is a Sub-Admin?"
              content="A sub-admin is a regular user you promote to have access to specific admin sections only. They cannot access sections you haven't enabled. You can change or revoke their permissions at any time."
              placement="bottom"
            />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Sub-Admin
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <UserCog className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-medium">No sub-admins yet</p>
          <p className="text-slate-400 text-xs mt-1">Click "Add Sub-Admin" to grant limited access to a user</p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const isExpanded = expanded === rec.id;
            return (
              <div key={rec.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {/* Row */}
                <div className="flex items-center gap-4 px-5 py-4">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-bold flex-shrink-0">
                    {rec.user?.name?.charAt(0).toUpperCase() ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{rec.user?.name ?? rec.userId}</p>
                    <p className="text-xs text-slate-400">{rec.user?.email}</p>
                  </div>
                  <div className="hidden sm:flex flex-wrap gap-1.5 max-w-xs">
                    {rec.permissions.slice(0, 4).map((p) => (
                      <span key={p} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                        {permLabel(p)}
                      </span>
                    ))}
                    {rec.permissions.length > 4 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                        +{rec.permissions.length - 4} more
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => setExpanded(isExpanded ? null : rec.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => setEditing(rec)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                {/* Expanded permission list */}
                {isExpanded && (
                  <div className="border-t border-slate-100 px-5 py-4 bg-slate-50">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                      Permissions ({rec.permissions.length}/{ALL_KEYS.length})
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {PERMISSION_GROUPS.flatMap((g) => g.items).map(({ key, label, desc }) => {
                        const has = rec.permissions.includes(key);
                        return (
                          <div
                            key={key}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${has ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-white border-slate-200 text-slate-400'}`}
                          >
                            {has
                              ? <CheckSquare className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                              : <Square className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />}
                            <div>
                              <p className="font-medium">{label}</p>
                              <p className="text-slate-400 text-xs leading-tight">{desc}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && <AddModal onClose={() => setShowAdd(false)} onSaved={load} />}
      {editing && <EditDrawer record={editing} onClose={() => setEditing(null)} onSaved={load} />}
    </div>
  );
}
