'use client';
import { useEffect, useRef, useState } from 'react';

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

const BULB_COLORS = [
  { on: '#ef4444', shadow: 'rgba(239,68,68,0.9)' },
  { on: '#22c55e', shadow: 'rgba(34,197,94,0.9)' },
  { on: '#facc15', shadow: 'rgba(250,204,21,0.9)' },
  { on: '#3b82f6', shadow: 'rgba(59,130,246,0.9)' },
  { on: '#f97316', shadow: 'rgba(249,115,22,0.9)' },
  { on: '#ec4899', shadow: 'rgba(236,72,153,0.9)' },
];

function LedBulbs({ tick, count = 14 }: { tick: number; count?: number }) {
  return (
    <div className="relative flex items-end justify-between w-full px-1 mb-1" aria-hidden="true">
      <div className="absolute top-[9px] left-0 right-0 h-px bg-white/10" />
      {Array.from({ length: count }).map((_, i) => {
        const c = BULB_COLORS[i % BULB_COLORS.length]!;
        const isOn = (tick + i) % 3 !== 0;
        return (
          <div key={i} className="flex flex-col items-center">
            <div className="w-px h-2 bg-white/20" />
            <div className="w-1.5 h-1 rounded-t-sm bg-neutral-500" />
            <div
              className="w-2.5 h-3.5 rounded-b-full rounded-t-sm transition-all duration-200"
              style={{
                background: isOn ? c.on : '#1f1f1f',
                boxShadow: isOn ? `0 0 6px 3px ${c.shadow}` : 'none',
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

function FlipCard({ value, label, isSecs }: { value: number; label: string; isSecs: boolean }) {
  const display = String(value).padStart(2, '0');
  const prevRef = useRef(display);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (prevRef.current !== display) {
      setFlipping(true);
      const t = setTimeout(() => setFlipping(false), 300);
      prevRef.current = display;
      return () => clearTimeout(t);
    }
  }, [display]);

  return (
    <div
      className="relative flex flex-col items-center rounded-2xl px-4 py-3 min-w-[64px]"
      style={{
        background: 'rgba(255,255,255,0.06)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255,255,255,0.12)',
        boxShadow: isSecs
          ? '0 0 18px 4px rgba(250,204,21,0.35), inset 0 1px 0 rgba(255,255,255,0.1)'
          : '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        animation: isSecs ? 'secsPulse 1s ease-in-out infinite' : undefined,
      }}
    >
      {/* top gloss */}
      <div className="absolute inset-x-0 top-0 h-1/2 rounded-t-2xl bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
      {/* divider line */}
      <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-px bg-black/30 z-10" />

      <span
        className="relative z-20 text-3xl font-black tabular-nums leading-none"
        style={{
          color: '#fff',
          textShadow: '0 0 12px rgba(250,204,21,0.8), 0 2px 4px rgba(0,0,0,0.6)',
          transform: flipping ? 'rotateX(90deg)' : 'rotateX(0deg)',
          transition: 'transform 0.15s ease-in',
          display: 'inline-block',
        }}
      >
        {display}
      </span>
      <span className="relative z-20 text-[10px] font-bold text-white/60 uppercase tracking-widest mt-1.5">
        {label}
      </span>

      <style>{`
        @keyframes secsPulse {
          0%,100% { box-shadow: 0 0 18px 4px rgba(250,204,21,0.35), inset 0 1px 0 rgba(255,255,255,0.1); }
          50%      { box-shadow: 0 0 28px 8px rgba(250,204,21,0.6),  inset 0 1px 0 rgba(255,255,255,0.1); }
        }
      `}</style>
    </div>
  );
}

function HurryBanner() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl mb-2"
      style={{
        background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 40%, #7c2d12 100%)',
        border: '1px solid rgba(239,68,68,0.4)',
        boxShadow: '0 0 24px 4px rgba(239,68,68,0.25)',
        animation: 'hurryPulse 1.8s ease-in-out infinite',
      }}
    >
      {/* sweep shimmer */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.08) 50%, transparent 70%)', animation: 'hurryShimmer 2.4s ease-in-out infinite' }} />

      <div className="relative flex items-center justify-center gap-2 px-4 py-2.5">
        {/* left flames */}
        <span className="text-xl leading-none" style={{ animation: 'flameDance 0.6s ease-in-out infinite alternate' }}>🔥</span>
        <span className="text-lg leading-none" style={{ animation: 'flameDance 0.6s ease-in-out infinite alternate-reverse', animationDelay: '0.15s' }}>🔥</span>

        <div className="flex flex-col items-center">
          <span className="text-white font-black text-sm uppercase tracking-widest leading-tight"
            style={{ textShadow: '0 0 12px rgba(251,191,36,0.9), 0 0 24px rgba(239,68,68,0.7)' }}>
            ⚡ Hurry! Limited Slots!
          </span>
          <span className="text-red-200/80 text-[10px] font-semibold uppercase tracking-wider mt-0.5"
            style={{ animation: 'blink 1.2s step-start infinite' }}>
            ● Selling out fast — grab yours now
          </span>
        </div>

        {/* right flames */}
        <span className="text-lg leading-none" style={{ animation: 'flameDance 0.6s ease-in-out infinite alternate-reverse', animationDelay: '0.3s' }}>🔥</span>
        <span className="text-xl leading-none" style={{ animation: 'flameDance 0.6s ease-in-out infinite alternate' }}>🔥</span>
      </div>

      <style>{`
        @keyframes hurryPulse {
          0%,100% { box-shadow: 0 0 24px 4px rgba(239,68,68,0.25); }
          50%      { box-shadow: 0 0 36px 10px rgba(239,68,68,0.5), 0 0 60px 16px rgba(249,115,22,0.2); }
        }
        @keyframes hurryShimmer {
          0%   { transform: translateX(-100%); }
          60%  { transform: translateX(200%); }
          100% { transform: translateX(200%); }
        }
        @keyframes flameDance {
          from { transform: scaleY(1) rotate(-4deg); }
          to   { transform: scaleY(1.18) rotate(4deg); }
        }
        @keyframes blink {
          0%,100% { opacity: 1; }
          50%     { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

export function Countdown({ target, compact }: { target: string; compact?: boolean }) {
  const [t, setT]       = useState(getTimeLeft(target));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setT(getTimeLeft(target));
      setTick((n) => n + 1);
    }, 500);
    return () => clearInterval(id);
  }, [target]);

  if (compact) {
    const parts: string[] = [];
    if (t.days > 0)  parts.push(`${t.days}d`);
    if (t.hours > 0) parts.push(`${t.hours}h`);
    parts.push(`${String(t.mins).padStart(2, '0')}m`);
    if (t.days === 0 && t.hours === 0) parts.push(`${String(t.secs).padStart(2, '0')}s`);
    return (
      <span className="inline-flex items-center gap-1 font-black tabular-nums text-white"
        style={{ fontVariantNumeric: 'tabular-nums' }}>
        {parts.map((p, i) => (
          <span key={i} className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-sm"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
            {p}
          </span>
        ))}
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
    <div className="flex flex-col items-center gap-1 w-full">
      <HurryBanner />
      <LedBulbs tick={tick} />
      <div className="flex gap-2">
        {units.map(({ label, value }) => (
          <FlipCard key={label} value={value} label={label} isSecs={label === 'Secs'} />
        ))}
      </div>
      <LedBulbs tick={tick + 3} />
    </div>
  );
}
