'use client';
import Link from 'next/link';
import { Shield, Star, Ticket, Trophy } from 'lucide-react';
import { Countdown } from '@/components/ui/Countdown';
import type { ApiCampaign } from '@/lib/types/api';
import type { Raffle } from '@bys/types';

interface HeroProps {
  campaign?: ApiCampaign | null;
  raffle?: Raffle | null;
}

function PriceCard({ price, maxTickets, soldTickets }: { price: string; maxTickets: number; soldTickets: number }) {
  return (
    <div
      className="relative inline-flex flex-col items-center rounded-2xl px-6 py-4 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, rgba(30,10,0,0.9) 0%, rgba(20,5,0,0.95) 100%)',
        border: '2px solid #d97706',
        boxShadow: '0 0 24px 6px rgba(217,119,6,0.5), 0 0 60px 10px rgba(217,119,6,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
      }}
    >
      {/* Light sweep */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.07) 50%, transparent 70%)',
          animation: 'lightSweep 3s ease-in-out infinite',
        }}
      />

      {/* Limited badge */}
      <div
        className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest text-black"
        style={{
          background: 'linear-gradient(90deg, #facc15, #f59e0b)',
          boxShadow: '0 0 10px rgba(250,204,21,0.7)',
          animation: 'badgePulse 1.5s ease-in-out infinite',
        }}
      >
        Limited Slots
      </div>

      {/* Floating ticket icon */}
      <div
        className="text-amber-400 mb-1"
        style={{ animation: 'floatTicket 2.5s ease-in-out infinite' }}
      >
        <Ticket className="w-5 h-5" />
      </div>

      <p className="text-amber-300/70 text-xs uppercase tracking-widest font-semibold">Per Ticket</p>
      <p
        className="font-black leading-none mt-0.5"
        style={{
          fontSize: '2.4rem',
          background: 'linear-gradient(135deg, #fde68a, #f59e0b, #fde68a)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textShadow: 'none',
          filter: 'drop-shadow(0 0 8px rgba(250,204,21,0.6))',
        }}
      >
        {price}
      </p>
      {soldTickets / maxTickets >= 0.5 && (
        <p className="text-amber-300/50 text-[11px] mt-1">{maxTickets.toLocaleString()} total · {soldTickets.toLocaleString()} sold</p>
      )}

      <style>{`
        @keyframes lightSweep {
          0%   { transform: translateX(-100%); }
          60%  { transform: translateX(200%); }
          100% { transform: translateX(200%); }
        }
        @keyframes badgePulse {
          0%,100% { box-shadow: 0 0 10px rgba(250,204,21,0.7); }
          50%     { box-shadow: 0 0 20px rgba(250,204,21,1); }
        }
        @keyframes floatTicket {
          0%,100% { transform: translateY(0px); }
          50%     { transform: translateY(-5px); }
        }
      `}</style>
    </div>
  );
}

function StatCards({ raffle }: { raffle: Raffle }) {
  const pct = raffle.maxTickets > 0 ? Math.round((raffle.soldTickets / raffle.maxTickets) * 100) : 0;
  const remaining = raffle.maxTickets - raffle.soldTickets;

  if (pct < 50) return null;

  const stats = [
    { label: 'Sold Tickets',    value: raffle.soldTickets.toLocaleString(), color: '#22c55e' },
    { label: 'Sold',            value: `${pct}%`,                           color: '#3b82f6' },
    { label: 'Status',          value: raffle.status,                       color: '#a855f7' },
    { label: 'Remaining',       value: remaining.toLocaleString(),          color: '#f97316' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-sm sm:max-w-none">
      {stats.map(({ label, value, color }) => (
        <div
          key={label}
          className="flex flex-col items-center rounded-xl px-3 py-2.5"
          style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(8px)',
            border: `1px solid ${color}40`,
            boxShadow: `0 0 12px ${color}20`,
          }}
        >
          <span className="text-lg font-black" style={{ color }}>{value}</span>
          <span className="text-[10px] text-white/50 uppercase tracking-wider mt-0.5">{label}</span>
        </div>
      ))}
    </div>
  );
}

function PickSlotButton({ href, price }: { href: string; price: string }) {
  return (
    <>
      <Link
        href={href}
        className="pick-slot-btn relative inline-flex items-center gap-2.5 rounded-2xl font-black text-black text-lg px-10 py-4 overflow-hidden select-none"
        style={{
          background: 'linear-gradient(90deg, #facc15 0%, #f59e0b 40%, #ef4444 80%, #facc15 100%)',
          backgroundSize: '200% 100%',
          boxShadow: '0 0 24px 6px rgba(250,204,21,0.5), 0 4px 20px rgba(0,0,0,0.4)',
          animation: 'gradShift 3s linear infinite',
        }}
      >
        {/* Ripple layer */}
        <span className="pick-slot-ripple absolute inset-0 rounded-2xl pointer-events-none" />
        {/* Ticket icon */}
        <Ticket
          className="w-5 h-5 relative z-10"
          style={{ animation: 'ticketWiggle 1.8s ease-in-out infinite' }}
        />
        <span className="relative z-10">Pick a Slot — {price}</span>
      </Link>

      <style>{`
        @keyframes gradShift {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes ticketWiggle {
          0%,100% { transform: rotate(0deg); }
          25%     { transform: rotate(-12deg); }
          75%     { transform: rotate(12deg); }
        }
        .pick-slot-btn {
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .pick-slot-btn:hover {
          transform: translateY(-3px) scale(1.03);
          box-shadow: 0 0 36px 10px rgba(250,204,21,0.7), 0 8px 30px rgba(0,0,0,0.5);
        }
        .pick-slot-btn:active .pick-slot-ripple {
          animation: ripple 0.5s ease-out;
        }
        @keyframes ripple {
          0%   { box-shadow: 0 0 0 0 rgba(255,255,255,0.5); }
          100% { box-shadow: 0 0 0 40px rgba(255,255,255,0); }
        }
      `}</style>
    </>
  );
}

export function HeroSection({ campaign, raffle }: HeroProps) {
  const drawDate   = campaign?.endsAt ?? raffle?.drawDate ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const bgImage    = campaign?.imageUrl;
  const title      = raffle?.prizeDescription ?? campaign?.title ?? 'Your Dream Car';
  const raffleHref = raffle ? `/raffles/${raffle.id}` : '/raffles';
  const ticketPrice = raffle ? `₱${raffle.ticketPrice.toLocaleString('en-PH')}` : null;

  return (
    <section
      className="relative min-h-screen flex items-center overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1a0030 0%, #0d0015 30%, #1a0800 60%, #0d0500 100%)' }}
    >
      {/* BYS palette orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full blur-[120px] opacity-30" style={{ background: '#8338EC' }} />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full blur-[100px] opacity-25" style={{ background: '#FB5607' }} />
        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full blur-[100px] opacity-20" style={{ background: '#FF006E' }} />
        <div className="absolute top-10 left-1/2 w-[300px] h-[300px] rounded-full blur-[80px] opacity-15" style={{ background: '#FFBE0B' }} />
        <div className="absolute bottom-1/4 right-1/4 w-[250px] h-[250px] rounded-full blur-[80px] opacity-15" style={{ background: '#3A86FF' }} />
      </div>

      {bgImage && (
        <div className="absolute inset-0 bg-cover bg-center opacity-10" style={{ backgroundImage: `url(${bgImage})` }} />
      )}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(10,0,20,0.85) 0%, rgba(10,0,20,0.5) 55%, transparent 100%)' }} />

      <div className="container-bys relative z-10 pt-[var(--nav-height)]">
        <div className="max-w-2xl py-20">
          <div className="flex items-center gap-2 mb-6">
            <span className="badge-green">🟢 Live Now</span>
            {raffle && <span className="text-dark-100 text-sm">{raffle.maxTickets} tickets only</span>}
          </div>

          {/* ── Animated hero headline ── */}
          <div className="mb-6 space-y-2">
            {/* WIN badge */}
            <div className="inline-flex items-center gap-2 mb-3">
              <span
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-black text-sm tracking-widest uppercase text-black"
                style={{
                  background: 'linear-gradient(90deg,#facc15,#f97316,#facc15)',
                  backgroundSize: '200% 100%',
                  animation: 'gradShift 2s linear infinite, winPop 1.2s ease-in-out infinite',
                  boxShadow: '0 0 20px rgba(250,204,21,0.7)',
                }}
              >
                🏆 YOU COULD WIN
              </span>
            </div>

            {/* Prize name — shimmer + letter pop */}
            <div className="overflow-hidden">
              <h1
                className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.05] uppercase tracking-tight"
                style={{
                  background: 'linear-gradient(90deg,#fff 0%,#fde68a 30%,#fb923c 55%,#ff006e 75%,#fff 100%)',
                  backgroundSize: '250% 100%',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  animation: 'textShimmer 3s linear infinite',
                  filter: 'drop-shadow(0 0 18px rgba(251,146,60,0.55))',
                }}
              >
                {title}
              </h1>
            </div>

            {/* Excitement sub-line */}
            <p
              className="text-lg sm:text-xl font-bold"
              style={{
                background: 'linear-gradient(90deg,#a5f3fc,#818cf8,#f0abfc)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'fadeSlideUp 0.8s ease-out both',
              }}
            >
              🎰 One lucky winner takes it all — could it be YOU?
            </p>
          </div>

          <p className="text-dark-100 text-lg leading-relaxed mb-8 max-w-lg" style={{ animation: 'fadeSlideUp 1s 0.2s ease-out both' }}>
            {ticketPrice
              ? <>Enter from just <span className="text-white font-semibold">{ticketPrice}</span>. Every slot is a real shot at the prize.</>
              : <>Enter for a chance to win extraordinary prizes. New raffles every month.</>
            }
          </p>

          <style>{`
            @keyframes textShimmer {
              0%   { background-position: 0% 50%; }
              100% { background-position: 250% 50%; }
            }
            @keyframes winPop {
              0%,100% { transform: scale(1); }
              50%     { transform: scale(1.06); }
            }
            @keyframes fadeSlideUp {
              from { opacity: 0; transform: translateY(18px); }
              to   { opacity: 1; transform: translateY(0); }
            }
            @keyframes gradShift {
              0%   { background-position: 0% 50%; }
              100% { background-position: 200% 50%; }
            }
          `}</style>

          {/* Price card */}
          {raffle && ticketPrice && (
            <div className="mb-8">
              <PriceCard price={ticketPrice} maxTickets={raffle.maxTickets} soldTickets={raffle.soldTickets} />
            </div>
          )}

          {/* Countdown */}
          <div className="mb-6">
            <p className="text-dark-200 text-xs uppercase tracking-widest mb-3">Draw closes in</p>
            <Countdown target={drawDate} />
          </div>

          {/* Stat cards */}
          {raffle && (
            <div className="mb-8">
              <StatCards raffle={raffle} />
            </div>
          )}

          {/* CTA buttons */}
          <div className="flex flex-wrap gap-4 mb-12">
            {raffle && ticketPrice
              ? <PickSlotButton href={raffleHref} price={ticketPrice} />
              : (
                <Link href={raffleHref} className="btn-primary text-base px-8 py-4">
                  Browse Raffles
                </Link>
              )
            }
            <Link href="/vehicles" className="btn-secondary text-base px-8 py-4">
              View All Prizes
            </Link>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-dark-100">
            {[
              { icon: Shield, text: 'Licensed & Regulated' },
              { icon: Star,   text: 'Verified Winners' },
              { icon: Trophy, text: 'Live Draws' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-brand-500" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
