'use client';
import { useEffect, useRef } from 'react';

const MESSAGES = [
  '🎉 Guaranteed Winner Every Draw!',
  '🎄 Only ₱250 Per Slot!',
  '🏆 Be The Lucky One!',
  '🎁 Win Your Dream Car This Christmas!',
  '⭐ Join Now — Limited Slots Left!',
];

const FLAKES = ['❄', '❅', '❆', '✦', '⋆'];
const ICONS  = ['🎄', '🎅', '⭐', '🎁', '🔔', '🦌'];

export function ChristmasOverlay() {
  const tickerRef = useRef<HTMLDivElement>(null);

  // Duplicate messages for seamless loop
  const allMessages = [...MESSAGES, ...MESSAGES];

  return (
    <>
      {/* ── Snowflakes ─────────────────────────────────────────────── */}
      <div className="snowflake-container" aria-hidden="true">
        {Array.from({ length: 30 }).map((_, i) => {
          const flake = i % 2 === 0 ? FLAKES[i % FLAKES.length] : ICONS[i % ICONS.length];
          const left  = `${(i * 3.4) % 100}%`;
          const delay = `${(i * 0.37) % 8}s`;
          const dur   = `${6 + (i % 6)}s`;
          const size  = i % 3 === 0 ? '1.1rem' : i % 3 === 1 ? '0.85rem' : '0.65rem';
          return (
            <span
              key={i}
              className="snowflake"
              style={{ left, animationDelay: delay, animationDuration: dur, fontSize: size }}
            >
              {flake}
            </span>
          );
        })}
      </div>

      {/* ── Flashing ticker banner ──────────────────────────────────── */}
      <div className="xmas-ticker-wrap" aria-label="Promotional messages">
        <div className="xmas-ticker" ref={tickerRef}>
          {allMessages.map((msg, i) => (
            <span key={i} className="xmas-ticker-item">
              {msg}
              <span className="xmas-ticker-sep">✦</span>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
