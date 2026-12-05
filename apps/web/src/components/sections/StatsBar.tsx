import { TRUST_STATS } from '@/lib/data/content';

export function StatsBar() {
  return (
    <div className="bg-dark-800 border-y border-dark-500">
      <div className="container-bys py-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST_STATS.map(({ label, value, icon }) => (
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
