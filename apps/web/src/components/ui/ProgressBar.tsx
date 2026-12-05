'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { progressPercent } from '@/lib/utils';
import { Flame, Zap, CheckCircle2, TrendingUp } from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';

/* ── helpers ── */
function useCountUp(target: number, duration = 900) {
  const [val, setVal] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const from = 0;
    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(from + (target - from) * ease));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    }
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return val;
}

/* ── compact variant (used in raffle cards) ── */
function CompactBar({ sold, max, className }: { sold: number; max: number; className?: string }) {
  const pct = progressPercent(sold, max);
  const barColor =
    pct >= 90 ? 'from-red-500 to-rose-400' :
    pct >= 70 ? 'from-amber-500 to-orange-400' :
                'from-emerald-500 to-teal-400';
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

/* ── full variant (non-compact) ── */
function FullBar({ sold, max, className }: { sold: number; max: number; className?: string }) {
  const pct       = progressPercent(sold, max);
  const remaining = max - sold;
  const animSold  = useCountUp(sold);
  const animRem   = useCountUp(remaining);
  const animPct   = useCountUp(pct);

  const [barVisible, setBarVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setBarVisible(true), 80); return () => clearTimeout(t); }, []);

  const urgency =
    pct >= 90 ? { label: 'Almost Gone!', icon: Flame,      grad: 'from-red-600 to-rose-500',     glow: 'rgba(239,68,68,0.5)',    text: 'text-red-300',    bg: 'bg-red-500/10',    border: 'border-red-500/25',    pulse: true  } :
    pct >= 70 ? { label: 'Selling Fast', icon: TrendingUp,  grad: 'from-amber-500 to-orange-400', glow: 'rgba(249,115,22,0.45)', text: 'text-amber-300',  bg: 'bg-amber-500/10',  border: 'border-amber-500/25',  pulse: true  } :
    pct >= 30 ? { label: 'Available',    icon: CheckCircle2, grad: 'from-emerald-500 to-teal-400', glow: 'rgba(16,185,129,0.4)',  text: 'text-emerald-300',bg: 'bg-emerald-500/10',border: 'border-emerald-500/25', pulse: false } :
                { label: 'Just Started', icon: Zap,          grad: 'from-brand-500 to-indigo-400', glow: 'rgba(99,102,241,0.35)', text: 'text-brand-300',  bg: 'bg-brand-500/10',  border: 'border-brand-500/25',  pulse: false };

  const Icon = urgency.icon;

  const REVEAL_AT = 50;

  if (pct < REVEAL_AT) return null;

  return (
    <div className={cn('space-y-4', className)}>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-3 gap-2">

        {/* Sold */}
        <div className="relative overflow-hidden rounded-2xl p-3 flex flex-col items-center gap-0.5"
          style={{ background: 'linear-gradient(145deg,rgba(52,211,153,0.08),rgba(16,185,129,0.04))', border: '1px solid rgba(52,211,153,0.18)' }}>
          <CheckCircle2 className="w-4 h-4 text-emerald-400 mb-0.5" />
          <span className="text-white font-black text-xl tabular-nums leading-none">{animSold.toLocaleString()}</span>
          <span className="text-emerald-400/70 text-[10px] font-semibold uppercase tracking-wider">sold</span>
          {/* corner glow */}
          <div className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full blur-xl opacity-40" style={{ background: '#34d399' }} />
        </div>

        {/* Percent + urgency */}
        <div className={cn('relative overflow-hidden rounded-2xl p-3 flex flex-col items-center gap-0.5', urgency.bg, urgency.border, 'border')}>
          <Icon className={cn('w-4 h-4 mb-0.5', urgency.text, urgency.pulse && 'animate-pulse')} />
          <span className={cn('font-black text-xl tabular-nums leading-none', urgency.text)}>{animPct}%</span>
          <span className={cn('text-[10px] font-bold uppercase tracking-wider', urgency.text, 'opacity-70')}>{urgency.label}</span>
          <div className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full blur-xl opacity-30" style={{ background: urgency.glow }} />
        </div>

        {/* Remaining */}
        <div className="relative overflow-hidden rounded-2xl p-3 flex flex-col items-center gap-0.5"
          style={{ background: 'linear-gradient(145deg,rgba(99,102,241,0.08),rgba(79,70,229,0.04))', border: '1px solid rgba(99,102,241,0.18)' }}>
          <TicketIcon size={16} className="mb-0.5 opacity-80" />
          <span className="text-white font-black text-xl tabular-nums leading-none">{animRem.toLocaleString()}</span>
          <span className="text-brand-400/70 text-[10px] font-semibold uppercase tracking-wider">remaining</span>
          <div className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full blur-xl opacity-30" style={{ background: '#6366f1' }} />
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="space-y-1.5">
        <div className="relative h-4 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>

          {/* Segment ticks */}
          {[25, 50, 75].map((tick) => (
            <div key={tick} className="absolute top-0 bottom-0 w-px z-10"
              style={{ left: `${tick}%`, background: 'rgba(255,255,255,0.12)' }} />
          ))}

          {/* Fill */}
          {pct > 0 && (
            <div
              className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-1000 ease-out relative overflow-hidden', urgency.grad)}
              style={{
                width: barVisible ? `${pct}%` : '0%',
                boxShadow: `0 0 14px 2px ${urgency.glow}`,
              }}
            >
              {/* shimmer */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: 'shimmerSlide 2.2s ease-in-out infinite' }} />
            </div>
          )}

          {/* Thumb dot at fill edge */}
          {pct > 2 && pct < 99 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white shadow-lg transition-[left] duration-1000 ease-out"
              style={{
                left: barVisible ? `calc(${pct}% - 6px)` : '0%',
                background: `linear-gradient(135deg, ${urgency.glow}, white)`,
                boxShadow: `0 0 8px 2px ${urgency.glow}`,
              }}
            />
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

      {/* ── Slots taken label ── */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-dark-400">
          <span className="text-white font-bold">{sold.toLocaleString()}</span>
          <span className="text-dark-500"> / {max.toLocaleString()} slots taken</span>
        </span>
        {pct > 0 && (
          <span className={cn('flex items-center gap-1 font-semibold', urgency.text)}>
            <Icon className="w-3 h-3" />
            {urgency.label}
          </span>
        )}
      </div>

      <style>{`
        @keyframes shimmerSlide {
          0%   { transform: translateX(-100%); }
          60%  { transform: translateX(200%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}

export function ProgressBar({ sold, max, className, compact }: {
  sold: number; max: number; className?: string; compact?: boolean;
}) {
  if (compact) return <CompactBar sold={sold} max={max} className={className} />;
  return <FullBar sold={sold} max={max} className={className} />;
}
