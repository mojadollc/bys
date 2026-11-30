'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Trophy, Ticket, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

interface WinnerEntry {
  prizeIndex: number;
  prizeLabel: string;
  winnerName: string | null;
  ticketNumber: number | null;
  avatarUrl: string | null;
  maskedPhone: string | null;
  revealedAt: string | null;
}

interface PublicResult {
  raffleId: string;
  raffleTitle: string;
  prizeDescription: string;
  winnerName: string;
  winningTicketNumber: number;
  drawnAt: string;
  resultPublishedAt: string;
  verificationStatus: string;
  mechanicRef: string | null;
  winners: WinnerEntry[];
}

function initials(name: string | null) {
  if (!name) return '?';
  return name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' });
}

export default function WinnersPage() {
  const { raffleId } = useParams<{ raffleId: string }>();
  const [result, setResult] = useState<PublicResult | null>(null);
  const [error, setError]   = useState<string | null>(null);

  useEffect(() => {
    fetch(`${BASE}/arena/results/${raffleId}`)
      .then((r) => {
        if (!r.ok) return r.json().then((e) => Promise.reject(e.message ?? 'Not available'));
        return r.json();
      })
      .then(setResult)
      .catch((e) => setError(typeof e === 'string' ? e : 'Results not yet published'));
  }, [raffleId]);

  if (error) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-sm">
          <AlertCircle className="w-12 h-12 text-dark-500 mx-auto" />
          <p className="text-dark-200 font-semibold text-lg">Results Not Available</p>
          <p className="text-dark-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 px-4 py-12">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-brand-500/8 blur-3xl" />
      </div>

      <div className="relative max-w-2xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" /> Official Results
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">{result.raffleTitle}</h1>
          <p className="text-dark-300 text-sm">{result.prizeDescription}</p>
          <p className="text-dark-500 text-xs">{fmtDate(result.drawnAt)}</p>
        </div>

        {/* Winners list */}
        {result.winners.length > 0 ? (
          <div className="space-y-4">
            {result.winners.map((w) => (
              <div
                key={w.prizeIndex}
                className="relative overflow-hidden bg-dark-800 border border-dark-700 rounded-2xl p-5 flex items-center gap-4"
              >
                {/* Left accent */}
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 to-brand-500 rounded-l-2xl" />

                {/* Avatar */}
                <div className="flex-shrink-0">
                  {w.avatarUrl ? (
                    <img
                      src={w.avatarUrl}
                      alt={w.winnerName ?? ''}
                      className="w-14 h-14 rounded-full object-cover border-2 border-amber-400/40"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-500/30 to-amber-500/30 border-2 border-amber-400/30 flex items-center justify-center">
                      <span className="text-white font-black text-lg">{initials(w.winnerName)}</span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-amber-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5" /> {w.prizeLabel}
                  </p>
                  <p className="text-white font-black text-xl truncate">{w.winnerName ?? '—'}</p>
                  {w.maskedPhone && (
                    <p className="text-dark-400 text-xs font-mono">{w.maskedPhone}</p>
                  )}
                  {w.revealedAt && (
                    <p className="text-dark-500 text-xs">{fmtDate(w.revealedAt)}</p>
                  )}
                </div>

                {/* Ticket number */}
                <div className="flex-shrink-0 text-right">
                  <p className="text-dark-500 text-xs flex items-center gap-1 justify-end">
                    <Ticket className="w-3 h-3" /> Ticket
                  </p>
                  <p className="text-brand-400 font-black font-mono text-2xl">
                    #{String(w.ticketNumber ?? 0).padStart(4, '0')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Fallback: no live picks recorded, show grand prize winner from Draw record */
          <div className="bg-dark-800 border border-dark-700 rounded-2xl p-8 text-center space-y-3">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-amber-400 text-xs font-bold uppercase tracking-wider">Grand Prize Winner</p>
            <p className="text-white font-black text-2xl">{result.winnerName}</p>
            <p className="text-brand-400 font-mono text-xl">
              #{String(result.winningTicketNumber ?? 0).padStart(4, '0')}
            </p>
          </div>
        )}

        {/* Footer verification badge */}
        <div className="flex items-center justify-center gap-2 text-dark-500 text-xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>
            {result.verificationStatus === 'VERIFIED' ? 'Verified draw' : 'Draw recorded'}
            {result.mechanicRef && ` · Ref: ${result.mechanicRef}`}
          </span>
        </div>
      </div>
    </div>
  );
}
