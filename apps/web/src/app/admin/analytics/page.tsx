'use client';
import { useEffect, useState } from 'react';
import { Globe, Monitor, Smartphone, Tablet, TrendingUp, FileText, Loader2 } from 'lucide-react';
import { adminApi, type AnalyticsSummary } from '@/lib/auth/admin-api';

const DAYS_OPTIONS = [7, 14, 30, 90];

const DEVICE_ICON: Record<string, React.ElementType> = {
  mobile:  Smartphone,
  tablet:  Tablet,
  desktop: Monitor,
};

function Bar({ value, max, color = 'bg-indigo-500' }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold text-white w-10 text-right flex-shrink-0">{value.toLocaleString()}</span>
    </div>
  );
}

function Sparkline({ data }: { data: Array<{ day: string; count: number }> }) {
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.count), 1);
  const w = 400;
  const h = 60;
  const step = w / Math.max(data.length - 1, 1);
  const points = data
    .map((d, i) => `${i * step},${h - (d.count / max) * (h - 4)}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-14" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke="#6366f1"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
    </svg>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminApi.getAnalyticsSummary(days)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const topCountry = data?.byCountry[0]?.count ?? 1;
  const topPage    = data?.byPage[0]?.count ?? 1;
  const totalDevices = data?.byDevice.reduce((s, d) => s + d.count, 0) ?? 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-black text-white">Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Real visitor traffic &amp; geography</p>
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
      ) : !data ? (
        <p className="text-gray-500 text-sm">Failed to load analytics.</p>
      ) : (
        <>
          {/* Total visits card + sparkline */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-gray-400 font-medium">Total Page Views</p>
                <p className="text-3xl font-black text-white mt-0.5">{data.total.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-0.5">Last {days} days</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <Sparkline data={data.byDay} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Countries */}
            <div className="lg:col-span-1 bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white">Top Countries</h2>
              </div>
              <div className="divide-y divide-gray-700/50">
                {data.byCountry.length === 0 && (
                  <p className="px-4 py-6 text-xs text-gray-500">No data yet.</p>
                )}
                {data.byCountry.map(({ country, count }) => (
                  <div key={country} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="text-sm text-gray-300 w-28 truncate flex-shrink-0">{country}</span>
                    <Bar value={count} max={topCountry} color="bg-indigo-500" />
                  </div>
                ))}
              </div>
            </div>

            {/* Top pages */}
            <div className="lg:col-span-2 bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-700 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white">Top Pages</h2>
              </div>
              <div className="divide-y divide-gray-700/50">
                {data.byPage.length === 0 && (
                  <p className="px-4 py-6 text-xs text-gray-500">No data yet.</p>
                )}
                {data.byPage.map(({ path, count }) => (
                  <div key={path} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="text-xs font-mono text-gray-300 w-48 truncate flex-shrink-0">{path}</span>
                    <Bar value={count} max={topPage} color="bg-emerald-500" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Devices */}
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white mb-4">Devices</h2>
            <div className="flex flex-wrap gap-4">
              {data.byDevice.map(({ device, count }) => {
                const Icon = DEVICE_ICON[device] ?? Monitor;
                const pct = totalDevices > 0 ? Math.round((count / totalDevices) * 100) : 0;
                return (
                  <div key={device} className="flex items-center gap-3 bg-gray-700/50 rounded-xl px-4 py-3 flex-1 min-w-[140px]">
                    <Icon className="w-5 h-5 text-indigo-400 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400 capitalize">{device}</p>
                      <p className="text-lg font-black text-white">{pct}%</p>
                      <p className="text-xs text-gray-500">{count.toLocaleString()} views</p>
                    </div>
                  </div>
                );
              })}
              {data.byDevice.length === 0 && (
                <p className="text-xs text-gray-500">No data yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
