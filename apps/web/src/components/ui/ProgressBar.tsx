import { cn } from '@/lib/utils';
import { progressPercent } from '@/lib/utils';

export function ProgressBar({ sold, max, className }: { sold: number; max: number; className?: string }) {
  const pct = progressPercent(sold, max);
  const color = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-brand-500' : 'bg-emerald-500';
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex justify-between text-xs text-dark-100">
        <span>{sold.toLocaleString()} sold</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 bg-dark-500 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-dark-200">{(max - sold).toLocaleString()} tickets remaining</p>
    </div>
  );
}
