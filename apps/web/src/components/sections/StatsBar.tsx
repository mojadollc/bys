import { TRUST_STATS } from '@/lib/data/content';

export function StatsBar() {
  return (
    <div className="bg-dark-800 border-y border-dark-500">
      <div className="container-bys py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {TRUST_STATS.map(({ label, value, icon }) => (
            <div key={label} className="text-center">
              <div className="text-3xl mb-2">{icon}</div>
              <div className="text-3xl font-black text-white mb-1">{value}</div>
              <div className="text-dark-200 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
