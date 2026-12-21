import { TRUST_STATS } from '@/lib/data/content';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

async function getLiveStats(): Promise<{ members: number; tickets: number } | null> {
  try {
    const res = await fetch(`${API}/analytics/public-stats`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M+`;
  if (n >= 1_000)     return `${Math.floor(n / 1_000)}k+`;
  return `${n}+`;
}

export async function StatsBar() {
  const live = await getLiveStats();

  const stats = TRUST_STATS.map((s) => {
    if (s.label === 'Active Members' && live && live.members > 0) {
      return { ...s, value: formatCount(live.members) };
    }
    return s;
  });

  return (
    <div className="bg-dark-800 border-y border-dark-500">
      <div className="container-bys py-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon }) => (
            <div key={label} className="text-center">
              <div className="text-xl mb-1">{icon}</div>
              <div className="text-xl font-black text-white leading-tight">{value}</div>
              <div className="text-dark-200 text-xs mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
