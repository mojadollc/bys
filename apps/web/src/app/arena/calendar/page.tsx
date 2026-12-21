'use client';
import { useEffect, useState } from 'react';
import { Calendar, Clock, Radio, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { authApi, type DrawEvent } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

const STATUS_COLOR: Record<string, string> = {
  SCHEDULED: 'border-l-blue-500',
  LIVE:      'border-l-red-500',
  COMPLETED: 'border-l-emerald-500',
  CANCELLED: 'border-l-dark-500',
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  SCHEDULED: <Clock className="w-4 h-4 text-blue-400" />,
  LIVE:      <Radio className="w-4 h-4 text-red-400 animate-pulse" />,
  COMPLETED: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  CANCELLED: <XCircle className="w-4 h-4 text-dark-400" />,
};

export default function ArenaCalendarPage() {
  const [events, setEvents] = useState<DrawEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi.listDrawEvents().then(setEvents).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Group by month
  const grouped = events.reduce<Record<string, DrawEvent[]>>((acc, ev) => {
    const month = new Date(ev.scheduledAt).toLocaleString('default', { month: 'long', year: 'numeric' });
    (acc[month] ??= []).push(ev);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-dark-900">
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
        <div className="flex items-center gap-3">
          <Calendar className="w-6 h-6 text-brand-500" />
          <h1 className="text-3xl font-black text-white">Event Calendar</h1>
        </div>
        <p className="text-dark-100">All scheduled and past MyLuckyWheels draw events.</p>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>
        ) : Object.keys(grouped).length === 0 ? (
          <p className="text-dark-200 text-center py-20">No events yet.</p>
        ) : (
          Object.entries(grouped).map(([month, evs]) => (
            <section key={month}>
              <h2 className="text-sm font-semibold text-dark-200 uppercase tracking-widest mb-3">{month}</h2>
              <div className="space-y-3">
                {evs.map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/arena/history/${ev.id}`}
                    className={`card p-4 flex items-center gap-4 border-l-4 ${STATUS_COLOR[ev.status]} hover:border-brand-500/40 transition-colors`}
                  >
                    <div className="flex-shrink-0">{STATUS_ICON[ev.status]}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold truncate">{ev.title}</p>
                      <p className="text-dark-200 text-xs mt-0.5">{ev.raffle?.title}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-dark-100 text-xs">{formatDate(ev.scheduledAt)}</p>
                      <p className="text-xs mt-0.5 font-semibold" style={{ color: ev.status === 'LIVE' ? '#f87171' : ev.status === 'COMPLETED' ? '#34d399' : '#60a5fa' }}>
                        {ev.status}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
