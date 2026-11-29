'use client';
import { useEffect, useState } from 'react';

function getTimeLeft(target: string) {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, mins: 0, secs: 0 };
  return {
    days:  Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    mins:  Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    secs:  Math.floor((diff % (1000 * 60)) / 1000),
  };
}

// Alternating Christmas red/green per unit
const XMAS = [
  { bg: 'bg-red-700/80',   border: 'border-red-500/60',   glow: '0 0 18px 2px rgba(220,38,38,0.55)'   },
  { bg: 'bg-green-700/80', border: 'border-green-500/60', glow: '0 0 18px 2px rgba(22,163,74,0.55)'   },
  { bg: 'bg-red-700/80',   border: 'border-red-500/60',   glow: '0 0 18px 2px rgba(220,38,38,0.55)'   },
  { bg: 'bg-green-700/80', border: 'border-green-500/60', glow: '0 0 18px 2px rgba(22,163,74,0.55)'   },
];

export function Countdown({ target, compact }: { target: string; compact?: boolean }) {
  const [t, setT]       = useState(getTimeLeft(target));
  const [blink, setBlink] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setT(getTimeLeft(target));
      setBlink((b) => !b);
    }, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (compact) {
    const parts = [];
    if (t.days > 0)  parts.push(`${t.days}d`);
    if (t.hours > 0) parts.push(`${t.hours}h`);
    parts.push(`${String(t.mins).padStart(2, '0')}m`);
    return (
      <span className="text-white font-bold tabular-nums">
        {parts.join(' ')}{t.days === 0 && t.hours === 0 ? ` ${String(t.secs).padStart(2, '0')}s` : ''}
      </span>
    );
  }

  const units = [
    { label: 'Days',  value: t.days },
    { label: 'Hours', value: t.hours },
    { label: 'Mins',  value: t.mins },
    { label: 'Secs',  value: t.secs },
  ];

  return (
    <div className="flex gap-2">
      {units.map(({ label, value }, i) => {
        const isSecs = label === 'Secs';
        const c = XMAS[i]!;
        return (
          <div
            key={label}
            className={`relative flex flex-col items-center ${c.bg} border ${c.border} rounded-xl px-3 py-2 min-w-[58px] overflow-hidden transition-all duration-300`}
            style={{
              boxShadow: c.glow,
              opacity: isSecs ? (blink ? 1 : 0.55) : 1,
              transform: isSecs ? (blink ? 'scale(1.06)' : 'scale(1)') : 'scale(1)',
            }}
          >
            {/* Shimmer stripe */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
            <span className="relative text-2xl font-black text-white tabular-nums drop-shadow-lg">
              {String(value).padStart(2, '0')}
            </span>
            <span className="relative text-[10px] font-bold text-white/80 uppercase tracking-widest mt-0.5">
              {label}
            </span>
            {/* Bottom star decoration */}
            <span className="absolute bottom-0.5 right-1 text-[8px] opacity-40 select-none">
              {i % 2 === 0 ? '⭐' : '🎄'}
            </span>
          </div>
        );
      })}
    </div>
  );
}
