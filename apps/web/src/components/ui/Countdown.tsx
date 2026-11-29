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

export function Countdown({ target, compact }: { target: string; compact?: boolean }) {
  const [t, setT] = useState(getTimeLeft(target));

  useEffect(() => {
    const id = setInterval(() => setT(getTimeLeft(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (compact) {
    const parts = [];
    if (t.days > 0)  parts.push(`${t.days}d`);
    if (t.hours > 0) parts.push(`${t.hours}h`);
    parts.push(`${String(t.mins).padStart(2,'0')}m`);
    return (
      <span className="text-white font-bold tabular-nums">
        {parts.join(' ')} {t.days === 0 && t.hours === 0 ? `${String(t.secs).padStart(2,'0')}s` : ''}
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
    <div className="flex gap-3">
      {units.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center bg-dark-700 border border-dark-500 rounded-xl px-3 py-2 min-w-[56px]">
          <span className="text-2xl font-bold text-white tabular-nums">{String(value).padStart(2, '0')}</span>
          <span className="text-2xs text-dark-200 uppercase tracking-wider">{label}</span>
        </div>
      ))}
    </div>
  );
}
