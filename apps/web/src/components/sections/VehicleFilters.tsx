'use client';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const CATEGORIES = ['ALL', 'SUV', 'SPORTS', 'ELECTRIC', 'LUXURY', 'TRUCK', 'SEDAN', 'VAN'];
const CONDITIONS = [
  { value: '', label: 'All Conditions' },
  { value: 'NEW', label: 'New' },
  { value: 'CERTIFIED', label: 'Certified Pre-Owned' },
  { value: 'USED', label: 'Used' },
];

export function VehicleFilters({ total }: { total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const activeCategory = params.get('category')?.toUpperCase() ?? 'ALL';
  const activeCondition = params.get('condition') ?? '';

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="mb-8 space-y-4">
      {/* Category pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => update('category', cat === 'ALL' ? '' : cat)}
            className={cn(
              'px-4 py-1.5 rounded-full text-sm font-medium border transition-all',
              activeCategory === cat
                ? 'bg-brand-500 border-brand-500 text-white'
                : 'bg-dark-700 border-dark-400 text-dark-100 hover:border-brand-500 hover:text-white',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Condition + count row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {CONDITIONS.map(({ value, label }) => (
            <button
              key={label}
              onClick={() => update('condition', value)}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-medium border transition-all',
                activeCondition === value
                  ? 'bg-dark-600 border-brand-500 text-white'
                  : 'bg-dark-700 border-dark-500 text-dark-200 hover:text-white',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-dark-200 text-sm">{total} vehicle{total !== 1 ? 's' : ''} found</p>
      </div>
    </div>
  );
}
