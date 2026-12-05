'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const FLAKES = ['❄', '❅', '❆', '✦', '⋆'];
const ICONS  = ['🎄', '🎅', '⭐', '🎁', '🔔', '🦌'];

const STATIC_MESSAGES = [
  '🎉 Guaranteed Winner Every Draw!',
  '🏆 Be The Lucky One!',
  '🎁 Win Your Dream Car This Christmas!',
  '⭐ Join Now — Limited Slots Left!',
];

export function ChristmasOverlay() {
  const pathname = usePathname();
  const [messages, setMessages] = useState<string[]>(STATIC_MESSAGES);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL ?? '/api';
    fetch(`${base}/raffles`)
      .then((r) => r.json())
      .then((raffles: { status: string; ticketPrice: string | number; title: string }[]) => {
        const active = raffles.filter((r) => r.status === 'ACTIVE');
        if (!active.length) return;
        const priceMessages = active.map((r) => {
          const price = Number(r.ticketPrice).toLocaleString('en-PH');
          return `🎄 Only ₱${price} Per Slot — ${r.title}!`;
        });
        setMessages([...priceMessages, ...STATIC_MESSAGES]);
      })
      .catch(() => { /* keep static messages */ });
  }, []);

  const allMessages = [...messages, ...messages];

  if (pathname.startsWith('/auth') || pathname.startsWith('/admin')) return null;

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
        <div className="xmas-ticker">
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
