'use client';
import { useEffect, useState } from 'react';
import { Trophy, Calendar, Quote, Loader2, Star } from 'lucide-react';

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

export default function WinnersPage() {
  const [stories, setStories] = useState<WinnerStory[]>([]);
  const [loading, setLoading] = useState(true);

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
      <div className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #FFBE0B 0%, #FB5607 50%, #FF006E 100%)' }}>
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative container-bys py-16 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 text-white text-sm font-semibold">
            <Trophy className="w-4 h-4" /> Official Winners
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
            Our Lucky Winners
          </h1>
          <p className="text-white/80 text-lg max-w-xl mx-auto">
            Real people, real prizes. Every draw is live-verified and transparent.
          </p>
          <div className="flex items-center justify-center gap-6 pt-2">
            {[
              { value: stories.length || '—', label: 'Winners' },
              { value: '100%', label: 'Live Verified' },
              { value: 'DTI', label: 'Registered' },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <p className="text-white font-black text-2xl">{value}</p>
                <p className="text-white/70 text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container-bys py-12">
        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <div className="text-center py-24 space-y-4">
            <Trophy className="w-16 h-16 text-slate-300 mx-auto" />
            <h2 className="text-slate-700 font-bold text-xl">No winners posted yet</h2>
            <p className="text-slate-400 text-sm">Check back after the next live draw!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story, i) => (
              <div
                key={story.id}
                className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                {/* Photo / gradient header */}
                <div className="relative h-52 flex-shrink-0">
                  {story.imageUrl ? (
                    <img
                      src={story.imageUrl}
                      alt={story.winnerName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"
                      style={{ background: `linear-gradient(135deg, ${['#FFBE0B,#FB5607', '#FB5607,#FF006E', '#8338EC,#3A86FF', '#FF006E,#FFBE0B'][i % 4]})` }}>
                      <span className="text-white font-black text-5xl opacity-80">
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
                      {[0,1,2,3,4].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
