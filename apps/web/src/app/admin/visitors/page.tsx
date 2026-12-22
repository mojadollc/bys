'use client';
import { useEffect, useState } from 'react';
import {
  Users, Eye, MousePointer, ShoppingCart, XCircle, CheckCircle2,
  TrendingUp, Loader2, Phone, Mail, MapPin, Monitor, Smartphone,
} from 'lucide-react';
import { adminApi, type VisitorFunnel, type AbandonedCheckout } from '@/lib/auth/admin-api';

const DAYS_OPTIONS = [7, 14, 30, 90];

function FunnelBar({ label, value, max, color, icon: Icon }: {
  label: string; value: number; max: number; color: string; icon: React.ElementType;
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center flex-shrink-0`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-gray-300">{label}</span>
          <span className="text-xs font-bold text-white">{value.toLocaleString()}</span>
        </div>
        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <span className="text-xs text-gray-500 w-10 text-right flex-shrink-0">{pct}%</span>
    </div>
  );
}

function StatCard({ label, value, sub, color, icon: Icon }: {
  label: string; value: number | string; sub?: string; color: string; icon: React.ElementType;
}) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-gray-400">{label}</p>
        <div className={`w-8 h-8 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <p className="text-2xl font-black text-white">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function VisitorsPage() {
  const [funnel, setFunnel] = useState<VisitorFunnel | null>(null);
  const [abandoned, setAbandoned] = useState<AbandonedCheckout[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'funnel' | 'abandoned' | 'leads'>('funnel');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      adminApi.getVisitorFunnel(days),
      adminApi.getAbandonedCheckouts(days),
    ])
      .then(([f, a]) => { setFunnel(f); setAbandoned(a); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const funnelMax = funnel?.sessions ?? 1;
  const conversionRate = funnel && funnel.sessions > 0
    ? ((funnel.purchases / funnel.sessions) * 100).toFixed(1)
    : '0.0';
  const leadConvRate = funnel && funnel.leads > 0
    ? ((funnel.leadsConverted / funnel.leads) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Visitor Intelligence</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track visitors, leads &amp; abandoned checkouts</p>
        </div>
        <div className="flex gap-1.5">
          {DAYS_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                days === d
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:text-white border border-gray-700'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
        </div>
      ) : !funnel ? (
        <p className="text-gray-500 text-sm">Failed to load visitor data.</p>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard label="Unique Sessions"    value={funnel.sessions}          sub={`Last ${days} days`}          color="bg-indigo-600"  icon={Users} />
            <StatCard label="Raffle Views"       value={funnel.raffleViews}       sub="Visitors who opened a raffle" color="bg-violet-600"  icon={Eye} />
            <StatCard label="Checkout Starts"    value={funnel.checkoutStarts}    sub="Entered checkout flow"        color="bg-amber-600"   icon={ShoppingCart} />
            <StatCard label="Purchases"          value={funnel.purchases}         sub={`${conversionRate}% conversion`} color="bg-emerald-600" icon={CheckCircle2} />
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard label="Captured Leads"     value={funnel.leads}             sub="Submitted contact info"       color="bg-blue-600"    icon={TrendingUp} />
            <StatCard label="Abandoned Checkouts" value={funnel.checkoutAbandoned} sub="Started but didn't pay"      color="bg-red-600"     icon={XCircle} />
            <StatCard label="Leads Converted"    value={funnel.leadsConverted}    sub={`${leadConvRate}% of leads`}  color="bg-teal-600"    icon={CheckCircle2} />
            <StatCard label="Slot Checks"        value={funnel.slotChecks}        sub="Slot grid interactions"       color="bg-pink-600"    icon={MousePointer} />
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-gray-800 border border-gray-700 rounded-xl p-1 w-fit">
            {(['funnel', 'abandoned', 'leads'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                  tab === t ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {t === 'funnel' ? 'Funnel' : t === 'abandoned' ? `Abandoned (${abandoned.length})` : `Leads (${funnel.leads})`}
              </button>
            ))}
          </div>

          {/* Funnel tab */}
          {tab === 'funnel' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-bold text-white">Conversion Funnel</h2>
                <FunnelBar label="Sessions"           value={funnel.sessions}          max={funnelMax} color="bg-indigo-500" icon={Users} />
                <FunnelBar label="Raffle Views"       value={funnel.raffleViews}       max={funnelMax} color="bg-violet-500" icon={Eye} />
                <FunnelBar label="Slot Checks"        value={funnel.slotChecks}        max={funnelMax} color="bg-pink-500"   icon={MousePointer} />
                <FunnelBar label="Checkout Started"   value={funnel.checkoutStarts}    max={funnelMax} color="bg-amber-500"  icon={ShoppingCart} />
                <FunnelBar label="Checkout Abandoned" value={funnel.checkoutAbandoned} max={funnelMax} color="bg-red-500"    icon={XCircle} />
                <FunnelBar label="Purchases"          value={funnel.purchases}         max={funnelMax} color="bg-emerald-500" icon={CheckCircle2} />
              </div>

              <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-700">
                  <h2 className="text-sm font-bold text-white">Top Raffles by Views</h2>
                </div>
                <div className="divide-y divide-gray-700/50">
                  {funnel.topRaffles.length === 0 && (
                    <p className="px-4 py-6 text-xs text-gray-500">No raffle views yet.</p>
                  )}
                  {funnel.topRaffles.map((r, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-3">
                      <span className="text-sm text-gray-300 truncate flex-1 min-w-0 mr-3">
                        {r.raffleTitle ?? r.raffleId ?? 'Unknown'}
                      </span>
                      <span className="text-sm font-bold text-white flex-shrink-0">{r.views.toLocaleString()} views</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Abandoned checkouts tab */}
          {tab === 'abandoned' && (
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Abandoned Checkouts</h2>
                <p className="text-xs text-gray-500 mt-0.5">Visitors who started checkout but didn&apos;t complete payment</p>
              </div>
              {abandoned.length === 0 ? (
                <p className="px-4 py-8 text-xs text-gray-500 text-center">No abandoned checkouts in this period.</p>
              ) : (
                <div className="divide-y divide-gray-700/50">
                  {abandoned.map((a, i) => (
                    <div key={i} className="px-4 py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {a.raffleTitle ?? 'Unknown raffle'}
                          </p>
                          {a.slotNumbers.length > 0 && (
                            <p className="text-xs text-indigo-300">
                              Slots: {a.slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          {new Date(a.abandonedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        {a.lead ? (
                          <>
                            <span className="flex items-center gap-1 text-xs text-emerald-400">
                              <Users className="w-3 h-3" /> {a.lead.name}
                            </span>
                            {a.lead.phone && (
                              <span className="flex items-center gap-1 text-xs text-gray-400">
                                <Phone className="w-3 h-3" /> {a.lead.phone}
                              </span>
                            )}
                            {a.lead.email && (
                              <span className="flex items-center gap-1 text-xs text-gray-400">
                                <Mail className="w-3 h-3" /> {a.lead.email}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-gray-600 italic">Anonymous visitor</span>
                        )}
                        {a.country && (
                          <span className="flex items-center gap-1 text-xs text-gray-500">
                            <MapPin className="w-3 h-3" /> {a.country}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          {a.device === 'mobile' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                          {a.device}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Leads tab */}
          {tab === 'leads' && (
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Captured Leads</h2>
                <p className="text-xs text-gray-500 mt-0.5">Visitors who voluntarily submitted contact information</p>
              </div>
              {funnel.recentLeads.length === 0 ? (
                <p className="px-4 py-8 text-xs text-gray-500 text-center">No leads captured yet.</p>
              ) : (
                <div className="divide-y divide-gray-700/50">
                  {funnel.recentLeads.map((lead) => (
                    <div key={lead.id} className="px-4 py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-white">{lead.name}</p>
                            {lead.convertedAt ? (
                              <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">Converted</span>
                            ) : (
                              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold">Not purchased</span>
                            )}
                          </div>
                          {lead.raffleTitle && (
                            <p className="text-xs text-gray-400">Interested in: <span className="text-indigo-300">{lead.raffleTitle}</span></p>
                          )}
                          {lead.slotNumbers.length > 0 && (
                            <p className="text-xs text-gray-500">
                              Slots: {lead.slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          {new Date(lead.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        {lead.phone && (
                          <span className="flex items-center gap-1 text-xs text-gray-300">
                            <Phone className="w-3 h-3 text-gray-500" /> {lead.phone}
                          </span>
                        )}
                        {lead.email && (
                          <span className="flex items-center gap-1 text-xs text-gray-300">
                            <Mail className="w-3 h-3 text-gray-500" /> {lead.email}
                          </span>
                        )}
                        {lead.session?.country && (
                          <span className="flex items-center gap-1 text-xs text-gray-500">
                            <MapPin className="w-3 h-3" /> {lead.session.country}
                          </span>
                        )}
                        {lead.session?.utmSource && (
                          <span className="text-xs text-gray-500">via {lead.session.utmSource}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
