import Link from 'next/link';
import Image from 'next/image';
import type { Raffle } from '@bys/types';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Countdown } from '@/components/ui/Countdown';
import { formatPrice } from '@/lib/utils';
import { Flame } from 'lucide-react';
import { TicketIcon } from '@/components/ui/TicketIcon';

export function RaffleCard({ raffle }: { raffle: Raffle }) {
  const image = raffle.imageUrl || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
  const soldPct = raffle.maxTickets > 0 ? (raffle.soldTickets / raffle.maxTickets) * 100 : 0;
  const isHot = soldPct >= 70;

  return (
    <Link
      href={`/raffles/${raffle.id}`}
      className="group relative flex flex-col rounded-3xl overflow-hidden transition-all duration-300 hover:-translate-y-1"
      style={{
        background: 'linear-gradient(145deg, #0d1117 0%, #161b27 50%, #0d1117 100%)',
        boxShadow: '0 4px 32px -4px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)',
      }}
    >
      {/* Animated border glow on hover */}
      <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ boxShadow: 'inset 0 0 0 1.5px rgba(249,115,22,0.5), 0 8px 48px -8px rgba(249,115,22,0.3)' }} />

      {/* Top shimmer */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(249,115,22,0.8), rgba(168,85,247,0.6), transparent)' }} />

      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden">
        <Image
          src={image} alt={raffle.title} fill
          className="object-cover group-hover:scale-105 transition-transform duration-700"
          sizes="(max-width: 768px) 100vw, 50vw" unoptimized
        />
        {/* Rich overlay */}
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, #0d1117 0%, rgba(13,17,23,0.5) 50%, rgba(13,17,23,0.1) 100%)' }} />

        {/* Badges row */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <Badge
            label={raffle.status}
            variant={raffle.status === 'ACTIVE' ? 'green' : raffle.status === 'COMPLETED' ? 'gray' : 'orange'}
          />
          {isHot && raffle.status === 'ACTIVE' && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black text-white"
              style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)', boxShadow: '0 0 12px rgba(239,68,68,0.5)' }}>
              <Flame className="w-3 h-3" /> HOT
            </span>
          )}
        </div>

        {/* Ticket count pill — bottom of image */}
        <div className="absolute bottom-3 right-3">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white backdrop-blur-md"
            style={{ background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <TicketIcon size={14} />
            {raffle.soldTickets.toLocaleString()} / {raffle.maxTickets.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1 gap-3">
        {/* Title */}
        <div>
          <h3 className="text-white font-black text-lg leading-tight mb-1 group-hover:text-orange-300 transition-colors">
            {raffle.title}
          </h3>
          <p className="text-slate-400 text-sm line-clamp-2 leading-relaxed">{raffle.description}</p>
        </div>

        {/* Progress — only shown at ≥50% sold */}
        {soldPct >= 50 && (
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">Tickets sold</span>
              <span className={`text-xs font-bold ${soldPct >= 90 ? 'text-red-400' : soldPct >= 70 ? 'text-orange-400' : 'text-emerald-400'}`}>
                {soldPct.toFixed(0)}%
              </span>
            </div>
            <ProgressBar sold={raffle.soldTickets} max={raffle.maxTickets} />
          </div>
        )}

        {/* Countdown */}
        {raffle.status === 'ACTIVE' && (
          <div className="rounded-2xl px-3 py-2.5"
            style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.15)' }}>
            <p className="text-orange-400/70 text-[10px] font-semibold uppercase tracking-wider mb-1">Draw closes in</p>
            <Countdown target={raffle.drawDate} />
          </div>
        )}

        {/* Price + CTA */}
        <div className="flex items-center justify-between pt-3 mt-auto"
          style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div>
            <p className="text-slate-500 text-[10px] uppercase tracking-wider">Per ticket</p>
            <p className="text-white font-black text-xl">{formatPrice(raffle.ticketPrice)}</p>
          </div>

          {raffle.status === 'ACTIVE' ? (
            <span className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-black text-white transition-all duration-200 group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #f97316, #ea580c)',
                boxShadow: '0 4px 20px -4px rgba(249,115,22,0.5)',
              }}>
              <TicketIcon size={16} /> Enter Now
            </span>
          ) : (
            <span className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold text-slate-300 transition-all"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
              View Details
            </span>
          )}
        </div>
      </div>

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(249,115,22,0.6), rgba(168,85,247,0.4), transparent)' }} />
    </Link>
  );
}
