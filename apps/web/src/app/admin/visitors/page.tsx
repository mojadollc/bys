'use client';
import { useEffect, useState } from 'react';
import {
  Users, Eye, MousePointer, ShoppingCart, XCircle, CheckCircle2,
  TrendingUp, Loader2, Phone, Mail, MapPin, Monitor, Smartphone,
  ChevronDown, ChevronUp, Clock, Tag, Home, CreditCard, Bell,
} from 'lucide-react';
import { adminApi, type VisitorFunnel, type AbandonedCheckout, type VisitorSession } from '@/lib/auth/admin-api';

const DAYS_OPTIONS = [7, 14, 30, 90];

const EVENT_META: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  PAGE_VIEW:          { label: 'Visited homepage',    color: 'text-gray-400',    icon: Home },
  RAFFLE_VIEW:        { label: 'Opened raffle',       color: 'text-indigo-400',  icon: Eye },
  SLOT_CHECKED:       { label: 'Checked slots',       color: 'text-blue-400',    icon: MousePointer },
  SLOT_SELECTED:      { label: 'Selected a slot',     color: 'text-violet-400',  icon: Tag },
  CHECKOUT_STARTED:   { label: 'Started checkout',    color: 'text-amber-400',   icon: ShoppingCart },
  CHECKOUT_ABANDONED: { label: 'Left without paying', color: 'text-red-400',     icon: XCircle },
  PURCHASE_COMPLETED: { label: 'Completed purchase',  color: 'text-emerald-400', icon: CreditCard },
  LEAD_CAPTURED:      { label: 'Submitted contact',   color: 'text-pink-400',    icon: Bell },
};

function JourneyBadge({ flag, label }: { flag: boolean; label: string }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
      flag ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-700 text-gray-600'
    }`}>
      {label}
    </span>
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
          <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <span className="text-xs text-gray-500 w-10 text-right flex-shrink-0">{pct}%</span>
    </div>
  );
}

function SessionRow({ s }: { s: VisitorSession }) {
  const [open, setOpen] = useState(false);

  const borderColor = s.purchased
    ? 'border-l-emerald-500'
    : s.abandoned
    ? 'border-l-red-500'
    : s.startedCheckout
    ? 'border-l-amber-500'
    : s.viewedRaffle
    ? 'border-l-indigo-500'
    : 'border-l-gray-700';

  return (
    <div className={`border-l-2 ${borderColor} bg-gray-800/60 rounded-r-xl mb-2 overflow-hidden`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-700/30 transition-colors"
      >
        <div className="flex-shrink-0 mt-0.5">
          {s.device === 'mobile'
            ? <Smartphone className="w-4 h-4 text-gray-500" />
            : <Monitor className="w-4 h-4 text-gray-500" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {s.lead ? (
              <span className="text-sm font-bold text-white">{s.lead.name}</span>
            ) : (
              <span className="text-sm font-medium text-gray-500 italic">Anonymous visitor</span>
            )}
            {s.lead?.phone && (
              <span className="flex items-center gap-1 text-xs text-gray-400">
                <Phone className="w-3 h-3" />{s.lead.phone}
              </span>
            )}
            {s.lead?.email && (
              <span className="flex items-center gap-1 text-xs text-gray-400">
                <Mail className="w-3 h-3" />{s.lead.email}
              </span>
            )}
          </div>

          {s.lastRaffleTitle && (
            <p className="text-xs text-indigo-300 truncate mb-1">
              {s.lastRaffleTitle}
              {s.allSlots.length > 0 && (
                <span className="text-gray-500 ml-1">
                  · Slots: {s.allSlots.slice(0, 6).map((n) => String(n).padStart(3, '0')).join(', ')}
                  {s.allSlots.length > 6 && ` +${s.allSlots.length - 6} more`}
                </span>
              )}
            </p>
          )}

          <div className="flex flex-wrap gap-1">
            <JourneyBadge flag={s.visitedHome}     label="Home" />
            <JourneyBadge flag={s.viewedRaffle}    label="Raffle" />
            <JourneyBadge flag={s.checkedSlots}    label="Slots" />
            <JourneyBadge flag={s.selectedSlot}    label="Selected" />
            <JourneyBadge flag={s.startedCheckout} label="Checkout" />
            <JourneyBadge flag={s.purchased}       label="Purchased" />
            <JourneyBadge flag={s.capturedLead}    label="Lead" />
          </div>
        </div>

        <div className="flex-shrink-0 text-right space-y-1">
          {s.country && (
            <div className="flex items-center gap-1 justify-end text-xs text-gray-500">
              <MapPin className="w-3 h-3" />
              {s.city ? `${s.city}, ` : ''}{s.country}
            </div>
          )}
          <div className="flex items-center gap-1 justify-end text-xs text-gray-600">
            <Clock className="w-3 h-3" />
            {new Date(s.lastSeenAt).toLocaleDateString()}
          </div>
          <div className="text-xs text-gray-600">{s.eventCount} events</div>
        </div>

        <div className="flex-shrink-0 ml-1 mt-1">
          {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-gray-700/50">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Full Journey</p>
          <div className="space-y-2">
            {s.events.map((ev, i) => {
              const meta = EVENT_META[ev.type] ?? { label: ev.type, color: 'text-gray-400', icon: Clock };
              const Icon = meta.icon;
              return (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
                      <Icon className={`w-3 h-3 ${meta.color}`} />
                    </div>
                    {i < s.events.length - 1 && <div className="w-px h-3 bg-gray-700 mt-0.5" />}
                  </div>
                  <div className="flex-1 min-w-0 pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold ${meta.color}`}>{meta.label}</span>
                      <span className="text-[10px] text-gray-600 flex-shrink-0">
                        {new Date(ev.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {' · '}{new Date(ev.at).toLocaleDateString()}
                      </span>
                    </div>
                    {ev.raffleTitle && <p className="text-xs text-gray-400 truncate">{ev.raffleTitle}</p>}
                    {ev.slotNumbers.length > 0 && (
                      <p className="text-xs text-indigo-300">
                        Slots: {ev.slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {s.lead && (
            <div className="mt-3 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-1">
              <p className="text-xs font-bold text-indigo-300">Contact Captured</p>
              <div className="flex flex-wrap gap-3">
                <span className="text-xs text-white font-semibold">{s.lead.name}</span>
                {s.lead.phone && <span className="flex items-center gap-1 text-xs text-gray-300"><Phone className="w-3 h-3" />{s.lead.phone}</span>}
                {s.lead.email && <span className="flex items-center gap-1 text-xs text-gray-300"><Mail className="w-3 h-3" />{s.lead.email}</span>}
                <span className="text-xs text-gray-500">via {s.lead.source}</span>
                {s.lead.convertedAt && <span className="text-xs text-emerald-400 font-bold">✓ Converted</span>}
              </div>
            </div>
          )}

          {s.utmSource && (
            <p className="text-xs text-gray-600 mt-2">Source: <span className="text-gray-400">{s.utmSource}</span></p>
          )}
          {s.referrer && (
            <p className="text-xs text-gray-600 mt-0.5 truncate">Referrer: <span className="text-gray-400">{s.referrer}</span></p>
          )}
        </div>
      )}
    </div>
  );
}

export default function VisitorsPage() {
  const [funnel,    setFunnel]    = useState<VisitorFunnel | null>(null);
  const [sessions,  setSessions]  = useState<VisitorSession[]>([]);
  const [abandoned, setAbandoned] = useState<AbandonedCheckout[]>([]);
  const [days,      setDays]      = useState(30);
  const [loading,   setLoading]   = useState(true);
  const [tab,       setTab]       = useState<'sessions' | 'funnel' | 'abandoned' | 'leads'>('sessions');
  const [filter,    setFilter]    = useState<'all' | 'leads' | 'abandoned' | 'purchased'>('all');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      adminApi.getVisitorFunnel(days),
      adminApi.getVisitorSessions(days),
      adminApi.getAbandonedCheckouts(days),
    ])
      .then(([f, s, a]) => { setFunnel(f); setSessions(s); setAbandoned(a); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const filtered = sessions.filter((s) => {
    if (filter === 'leads')     return s.capturedLead;
    if (filter === 'abandoned') return s.abandoned;
    if (filter === 'purchased') return s.purchased;
    return true;
  });

  const conversionRate = funnel && funnel.sessions > 0
    ? ((funnel.purchases / funnel.sessions) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Visitor Intelligence</h1>
          <p className="text-sm text-gray-500 mt-0.5">Every visitor journey — anonymous to customer</p>
        </div>
        <div className="flex gap-1.5">
          {DAYS_OPTIONS.map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                days === d ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white border border-gray-700'
              }`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
        </div>
      ) : (
        <>
          {funnel && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <StatCard label="Unique Sessions"     value={funnel.sessions}          sub={`Last ${days} days`}             color="bg-indigo-600"  icon={Users} />
              <StatCard label="Raffle Views"        value={funnel.raffleViews}       sub="Opened a raffle page"            color="bg-violet-600"  icon={Eye} />
              <StatCard label="Checkout Starts"     value={funnel.checkoutStarts}    sub="Entered checkout"                color="bg-amber-600"   icon={ShoppingCart} />
              <StatCard label="Purchases"           value={funnel.purchases}         sub={`${conversionRate}% conversion`} color="bg-emerald-600" icon={CheckCircle2} />
              <StatCard label="Captured Leads"      value={funnel.leads}             sub="Submitted contact info"          color="bg-blue-600"    icon={TrendingUp} />
              <StatCard label="Abandoned Checkouts" value={funnel.checkoutAbandoned} sub="Left without paying"             color="bg-red-600"     icon={XCircle} />
              <StatCard label="Slot Checks"         value={funnel.slotChecks}        sub="Viewed slot grid"                color="bg-pink-600"    icon={MousePointer} />
              <StatCard label="Leads Converted"     value={funnel.leadsConverted}    sub="Lead → purchase"                 color="bg-teal-600"    icon={CheckCircle2} />
            </div>
          )}

          <div className="flex gap-1 bg-gray-800 border border-gray-700 rounded-xl p-1 w-fit flex-wrap">
            {([
              { key: 'sessions',  label: `All Visitors (${sessions.length})` },
              { key: 'funnel',    label: 'Funnel' },
              { key: 'abandoned', label: `Abandoned (${abandoned.length})` },
              { key: 'leads',     label: `Leads (${funnel?.leads ?? 0})` },
            ] as const).map(({ key, label }) => (
              <button key={key} onClick={() => setTab(key)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  tab === key ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Sessions tab */}
          {tab === 'sessions' && (
            <div className="space-y-3">
              <div className="flex gap-2 flex-wrap items-center">
                {([
                  { key: 'all',       label: 'All' },
                  { key: 'leads',     label: '📋 Has contact' },
                  { key: 'abandoned', label: '⚠️ Abandoned' },
                  { key: 'purchased', label: '✅ Purchased' },
                ] as const).map(({ key, label }) => (
                  <button key={key} onClick={() => setFilter(key)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      filter === key ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 border border-gray-700 hover:text-white'
                    }`}>
                    {label}
                  </button>
                ))}
                <span className="text-xs text-gray-600 ml-1">{filtered.length} visitors</span>
              </div>

              {filtered.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-12">No visitors match this filter yet.</p>
              ) : (
                <div>{filtered.map((s) => <SessionRow key={s.sessionId} s={s} />)}</div>
              )}
            </div>
          )}

          {/* Funnel tab */}
          {tab === 'funnel' && funnel && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-bold text-white">Conversion Funnel</h2>
                <FunnelBar label="Sessions"           value={funnel.sessions}          max={funnel.sessions} color="bg-indigo-500"  icon={Users} />
                <FunnelBar label="Raffle Views"       value={funnel.raffleViews}       max={funnel.sessions} color="bg-violet-500"  icon={Eye} />
                <FunnelBar label="Slot Checks"        value={funnel.slotChecks}        max={funnel.sessions} color="bg-pink-500"    icon={MousePointer} />
                <FunnelBar label="Checkout Started"   value={funnel.checkoutStarts}    max={funnel.sessions} color="bg-amber-500"   icon={ShoppingCart} />
                <FunnelBar label="Checkout Abandoned" value={funnel.checkoutAbandoned} max={funnel.sessions} color="bg-red-500"     icon={XCircle} />
                <FunnelBar label="Purchases"          value={funnel.purchases}         max={funnel.sessions} color="bg-emerald-500" icon={CheckCircle2} />
              </div>
              <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-700">
                  <h2 className="text-sm font-bold text-white">Top Raffles by Views</h2>
                </div>
                <div className="divide-y divide-gray-700/50">
                  {funnel.topRaffles.length === 0 && <p className="px-4 py-6 text-xs text-gray-500">No raffle views yet.</p>}
                  {funnel.topRaffles.map((r, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-3">
                      <span className="text-sm text-gray-300 truncate flex-1 min-w-0 mr-3">{r.raffleTitle ?? r.raffleId ?? 'Unknown'}</span>
                      <span className="text-sm font-bold text-white flex-shrink-0">{r.views.toLocaleString()} views</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Abandoned tab */}
          {tab === 'abandoned' && (
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Abandoned Checkouts</h2>
                <p className="text-xs text-gray-500 mt-0.5">Started checkout but did not complete payment</p>
              </div>
              {abandoned.length === 0 ? (
                <p className="px-4 py-8 text-xs text-gray-500 text-center">No abandoned checkouts in this period.</p>
              ) : (
                <div className="divide-y divide-gray-700/50">
                  {abandoned.map((a, i) => (
                    <div key={i} className="px-4 py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{a.raffleTitle ?? 'Unknown raffle'}</p>
                          {a.slotNumbers.length > 0 && (
                            <p className="text-xs text-indigo-300">Slots: {a.slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}</p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">{new Date(a.abandonedAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        {a.lead ? (
                          <>
                            <span className="flex items-center gap-1 text-xs text-emerald-400"><Users className="w-3 h-3" />{a.lead.name}</span>
                            {a.lead.phone && <span className="flex items-center gap-1 text-xs text-gray-400"><Phone className="w-3 h-3" />{a.lead.phone}</span>}
                            {a.lead.email && <span className="flex items-center gap-1 text-xs text-gray-400"><Mail className="w-3 h-3" />{a.lead.email}</span>}
                          </>
                        ) : (
                          <span className="text-xs text-gray-600 italic">Anonymous visitor</span>
                        )}
                        {a.country && <span className="flex items-center gap-1 text-xs text-gray-500"><MapPin className="w-3 h-3" />{a.country}</span>}
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          {a.device === 'mobile' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}{a.device}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Leads tab */}
          {tab === 'leads' && funnel && (
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700">
                <h2 className="text-sm font-bold text-white">Captured Leads</h2>
                <p className="text-xs text-gray-500 mt-0.5">Visitors who submitted their contact information</p>
              </div>
              {funnel.recentLeads.length === 0 ? (
                <p className="px-4 py-8 text-xs text-gray-500 text-center">No leads captured yet.</p>
              ) : (
                <div className="divide-y divide-gray-700/50">
                  {funnel.recentLeads.map((lead) => (
                    <div key={lead.id} className="px-4 py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-white">{lead.name}</p>
                            {lead.convertedAt
                              ? <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">✓ Purchased</span>
                              : <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold">Not purchased</span>}
                            <span className="text-xs text-gray-600">via {lead.source}</span>
                          </div>
                          {lead.raffleTitle && (
                            <p className="text-xs text-gray-400">Interested in: <span className="text-indigo-300">{lead.raffleTitle}</span></p>
                          )}
                          {lead.slotNumbers.length > 0 && (
                            <p className="text-xs text-gray-500">Slots: {lead.slotNumbers.map((n) => String(n).padStart(3, '0')).join(', ')}</p>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">{new Date(lead.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        {lead.phone && <span className="flex items-center gap-1 text-xs text-gray-300"><Phone className="w-3 h-3 text-gray-500" />{lead.phone}</span>}
                        {lead.email && <span className="flex items-center gap-1 text-xs text-gray-300"><Mail className="w-3 h-3 text-gray-500" />{lead.email}</span>}
                        {lead.session?.country && <span className="flex items-center gap-1 text-xs text-gray-500"><MapPin className="w-3 h-3" />{lead.session.country}</span>}
                        {lead.session?.utmSource && <span className="text-xs text-gray-500">via {lead.session.utmSource}</span>}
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
