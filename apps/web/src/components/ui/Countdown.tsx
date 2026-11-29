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

// Christmas light bulb colors cycling
const BULB_COLORS = [
  { on: '#ef4444', off: '#7f1d1d', shadow: 'rgba(239,68,68,0.9)' },   // red
  { on: '#22c55e', off: '#14532d', shadow: 'rgba(34,197,94,0.9)' },   // green
  { on: '#facc15', off: '#713f12', shadow: 'rgba(250,204,21,0.9)' },  // yellow
  { on: '#3b82f6', off: '#1e3a5f', shadow: 'rgba(59,130,246,0.9)' },  // blue
  { on: '#f97316', off: '#7c2d12', shadow: 'rgba(249,115,22,0.9)' },  // orange
  { on: '#ec4899', off: '#831843', shadow: 'rgba(236,72,153,0.9)' },  // pink
];

const NUM_BULBS = 16;

function ChristmasLights({ tick }: { tick: number }) {
  return (
    <div className="relative flex items-end justify-center w-full mb-1" aria-hidden="true">
      {/* Wire */}
      <div className="absolute top-2 left-0 right-0 h-px bg-dark-400/60" />
      {/* Bulbs */}
      <div className="relative flex justify-between w-full px-1">
        {Array.from({ length: NUM_BULBS }).map((_, i) => {
          const c = BULB_COLORS[i % BULB_COLORS.length]!;
          // Sequential wave: bulb i is ON when (tick + i) % 3 !== 0
          const isOn = (tick + i) % 3 !== 0;
          return (
            <div key={i} className="flex flex-col items-center">
              {/* Wire drop */}
              <div className="w-px h-2 bg-dark-400/60" />
              {/* Bulb cap */}
              <div className="w-1.5 h-1 rounded-t-sm" style={{ background: '#555' }} />
              {/* Bulb body */}
              <div
                className="w-2.5 h-3.5 rounded-b-full rounded-t-sm transition-all duration-200"
                style={{
                  background: isOn ? c.on : c.off,
                  boxShadow: isOn ? `0 0 6px 3px ${c.shadow}, 0 0 12px 4px ${c.shadow}` : 'none',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

const UNIT_COLORS = [
  { bg: 'linear-gradient(135deg,#7f1d1d,#dc2626)', border: '#ef4444', glow: 'rgba(220,38,38,0.6)' },
  { bg: 'linear-gradient(135deg,#14532d,#16a34a)', border: '#22c55e', glow: 'rgba(34,197,94,0.6)' },
  { bg: 'linear-gradient(135deg,#7f1d1d,#dc2626)', border: '#ef4444', glow: 'rgba(220,38,38,0.6)' },
  { bg: 'linear-gradient(135deg,#14532d,#16a34a)', border: '#22c55e', glow: 'rgba(34,197,94,0.6)' },
];

export function Countdown({ target, compact }: { target: string; compact?: boolean }) {
  const [t, setT]     = useState(getTimeLeft(target));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setT(getTimeLeft(target));
      setTick((n) => n + 1);
    }, 500);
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
    <div className="flex flex-col items-center gap-1">
      {/* Christmas lights string above the timer */}
      <ChristmasLights tick={tick} />

      <div className="flex gap-2">
        {units.map(({ label, value }, i) => {
          const c = UNIT_COLORS[i]!;
          const isSecs = label === 'Secs';
          return (
            <div
              key={label}
              className="relative flex flex-col items-center rounded-xl px-3 py-2 min-w-[58px] overflow-hidden"
              style={{
                background: c.bg,
                border: `1.5px solid ${c.border}`,
                boxShadow: `0 0 14px 2px ${c.glow}`,
                transform: isSecs && tick % 2 === 0 ? 'scale(1.07)' : 'scale(1)',
                transition: 'transform 0.25s ease, box-shadow 0.25s ease',
              }}
            >
              {/* Gloss */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/15 to-transparent pointer-events-none rounded-xl" />
              <span className="relative text-2xl font-black text-white tabular-nums drop-shadow-lg leading-none">
                {String(value).padStart(2, '0')}
              </span>
              <span className="relative text-[10px] font-bold text-white/80 uppercase tracking-widest mt-1">
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Christmas lights string below the timer */}
      <ChristmasLights tick={tick + 3} />
    </div>
  );
}
