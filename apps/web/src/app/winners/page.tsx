'use client';
import { useEffect, useRef, useState } from 'react';
import { Trophy, Calendar, Quote, Loader2, Star, Sparkles } from 'lucide-react';
import { useInView } from '@/hooks/useInView';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

interface WinnerStory {
  id: string;
  winnerName: string;
  carName: string;
  imageUrl: string;
  quote: string;
  raffleTitle: string;
  drawnAt: string;
  sortOrder: number;
}

function initials(name: string) {
  return name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
}

const GRADIENTS = [
  '#FFBE0B,#FB5607',
  '#FB5607,#FF006E',
  '#8338EC,#3A86FF',
  '#FF006E,#FFBE0B',
];

function WinnerCard({ story, index }: { story: WinnerStory; index: number }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const delay = (index % 3) * 100;

  return (
    <div
      ref={ref}
      className="shimmer-card reveal-scale bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-500 flex flex-col"
      style={{
        transitionDelay: inView ? `${delay}ms` : '0ms',
        ...(inView ? { opacity: 1, transform: 'scale(1)' } : {}),
      }}
    >
      {/* Photo / gradient header */}
      <div className="relative h-52 flex-shrink-0 overflow-hidden">
        {story.imageUrl ? (
          <img
            src={story.imageUrl}
            alt={story.winnerName}
            className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${GRADIENTS[index % 4]})` }}
          >
            <span className="text-white font-black text-5xl opacity-80 animate-float-y">
              {initials(story.winnerName)}
            </span>
          </div>
        )}
        {/* Trophy badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm text-amber-400 text-xs font-bold px-2.5 py-1 rounded-full">
          <Trophy className="w-3 h-3" /> Winner
        </div>
        {/* Prize tag */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-4 py-3">
          <p className="text-white font-black text-lg leading-tight truncate">{story.carName}</p>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-5 space-y-3">
        <div>
          <p className="text-slate-900 font-black text-xl">{story.winnerName}</p>
          <div className="flex items-center gap-1.5 mt-1">
            {[0, 1, 2, 3, 4].map((s) => (
              <Star
                key={s}
                className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                style={{ animationDelay: `${s * 80}ms` }}
              />
            ))}
          </div>
        </div>

        {/* Quote */}
        <div className="relative bg-slate-50 rounded-2xl px-4 py-3">
          <Quote className="w-4 h-4 text-brand-400 mb-1 opacity-60" />
          <p className="text-slate-600 text-sm leading-relaxed italic">{story.quote}</p>
        </div>

        {/* Meta */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
          <p className="text-slate-500 text-xs truncate max-w-[60%]">{story.raffleTitle}</p>
          <div className="flex items-center gap-1 text-slate-400 text-xs flex-shrink-0">
            <Calendar className="w-3 h-3" />
            {fmtDate(story.drawnAt)}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBadge({ value, label, delay }: { value: string | number; label: string; delay: number }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className="text-center animate-count-up"
      style={{ animationDelay: `${delay}ms`, animationPlayState: inView ? 'running' : 'paused' }}
    >
      <p className="text-white font-black text-2xl">{value}</p>
      <p className="text-white/70 text-xs">{label}</p>
    </div>
  );
}

export default function WinnersPage() {
  const [stories, setStories] = useState<WinnerStory[]>([]);
  const [loading, setLoading] = useState(true);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${BASE}/admin/winner-stories/public`)
      .then((r) => r.json())
      .then((data) => setStories(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-16">
      {/* Hero */}
      <div
        className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #FFBE0B 0%, #FB5607 50%, #FF006E 100%)' }}
      >
        {/* Animated background orbs */}
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-white/10 blur-3xl animate-float-y" style={{ animationDelay: '0s' }} />
        <div className="absolute -bottom-16 -right-16 w-80 h-80 rounded-full bg-white/10 blur-3xl animate-float-y" style={{ animationDelay: '1.2s' }} />

        <div ref={heroRef} className="relative container-bys py-16 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 text-white text-sm font-semibold animate-blur-in delay-0">
            <Trophy className="w-4 h-4 animate-float-y" /> Official Winners
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight animate-reveal-up delay-100">
            Our Lucky Winners
          </h1>
          <p className="text-white/80 text-lg max-w-xl mx-auto animate-reveal-up delay-200">
            Real people, real prizes. Every draw is live-verified and transparent.
          </p>
          <div className="flex items-center justify-center gap-8 pt-2">
            <StatBadge value={stories.length || '—'} label="Winners" delay={300} />
            <StatBadge value="100%" label="Live Verified" delay={450} />
          </div>
        </div>
      </div>

      <div className="container-bys py-12">
        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <div className="text-center py-24 space-y-4 animate-blur-in">
            <Trophy className="w-16 h-16 text-slate-300 mx-auto animate-float-y" />
            <h2 className="text-slate-700 font-bold text-xl">No winners posted yet</h2>
            <p className="text-slate-400 text-sm">Check back after the next live draw!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story, i) => (
              <WinnerCard key={story.id} story={story} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
