import { cn } from '@/lib/utils';
import { progressPercent } from '@/lib/utils';
import { Flame, Ticket, CheckCircle2 } from 'lucide-react';

export function ProgressBar({ sold, max, className, compact }: {
  sold: number; max: number; className?: string; compact?: boolean;
}) {
  const pct       = progressPercent(sold, max);
  const remaining = max - sold;

  const barColor =
    pct >= 90 ? 'from-red-500 to-red-400' :
    pct >= 70 ? 'from-brand-600 to-amber-400' :
                'from-emerald-500 to-brand-400';

  const glowColor =
    pct >= 90 ? 'shadow-[0_0_12px_2px_rgba(239,68,68,0.5)]' :
    pct >= 70 ? 'shadow-[0_0_12px_2px_rgba(249,115,22,0.5)]' :
                'shadow-[0_0_12px_2px_rgba(16,185,129,0.4)]';

  const urgency =
    pct >= 90 ? { label: 'Almost Gone!', cls: 'text-red-400 bg-red-500/10 border-red-500/20' } :
    pct >= 70 ? { label: 'Selling Fast', cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' } :
    pct >= 30 ? { label: 'Available',    cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' } :
                { label: 'Just Started', cls: 'text-brand-400 bg-brand-500/10 border-brand-500/20' };

  if (compact) {
    return (
      <div className={cn('space-y-1', className)}>
        <div className="flex justify-between text-xs text-dark-200 mb-1">
          <span>{sold.toLocaleString()} sold</span>
          <span className="font-semibold text-white">{pct}%</span>
        </div>
        <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', barColor)}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>

      {/* Stats row */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Sold pill */}
        <div className="flex items-center gap-1.5 bg-dark-700 border border-dark-500 rounded-full px-3 py-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          <span className="text-white text-xs font-bold">{sold.toLocaleString()}</span>
          <span className="text-dark-300 text-xs">sold</span>
        </div>

        {/* Percent pill */}
        <div className={cn('flex items-center gap-1.5 border rounded-full px-3 py-1 text-xs font-bold', urgency.cls)}>
          <Flame className="w-3 h-3" />
          {pct}%
        </div>

        {/* Urgency label */}
        <div className={cn('flex items-center gap-1 border rounded-full px-3 py-1 text-xs font-semibold', urgency.cls)}>
          {urgency.label}
        </div>

        {/* Remaining pill — pushed right */}
        <div className="ml-auto flex items-center gap-1.5 bg-dark-700 border border-dark-500 rounded-full px-3 py-1">
          <Ticket className="w-3 h-3 text-brand-400" />
          <span className="text-white text-xs font-bold">{remaining.toLocaleString()}</span>
          <span className="text-dark-300 text-xs">remaining</span>
        </div>
      </div>

      {/* Bar track */}
      <div className="relative h-3 bg-dark-700 rounded-full overflow-hidden border border-dark-600">
        {/* Segment ticks */}
        {[25, 50, 75].map((tick) => (
          <div
            key={tick}
            className="absolute top-0 bottom-0 w-px bg-dark-500/60 z-10"
            style={{ left: `${tick}%` }}
          />
        ))}

        {/* Fill */}
        {pct > 0 && (
          <div
            className={cn(
              'h-full rounded-full bg-gradient-to-r transition-all duration-700',
              barColor, glowColor,
            )}
            style={{ width: `${pct}%` }}
          >
            {/* Shimmer sweep */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer rounded-full" />
          </div>
        )}
      </div>

      {/* Scale labels */}
      <div className="flex justify-between text-[10px] text-dark-500 px-0.5">
        <span>0</span>
        <span>{Math.round(max * 0.25).toLocaleString()}</span>
        <span>{Math.round(max * 0.5).toLocaleString()}</span>
        <span>{Math.round(max * 0.75).toLocaleString()}</span>
        <span>{max.toLocaleString()}</span>
      </div>

    </div>
  );
}
