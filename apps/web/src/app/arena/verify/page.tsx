'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, Hash, Search, XCircle, Loader2, CheckCircle2, ExternalLink, Download } from 'lucide-react';
import Link from 'next/link';
import { authApi, type DrawSnapshot, type PublicDrawResult } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

interface SnapshotResult {
  snapshot: DrawSnapshot;
  result: PublicDrawResult | null;
}

function VerifyContent() {
  const searchParams = useSearchParams();

  const [raffleId, setRaffleId] = useState(() => searchParams.get('raffleId') ?? '');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SnapshotResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [hashInput, setHashInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ match: boolean } | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Auto-lookup when arriving from a raffle page link
  useEffect(() => {
    const id = searchParams.get('raffleId');
    if (id) lookup(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function lookup(overrideId?: string) {
    const id = (overrideId ?? raffleId).trim();
    if (!id) return;
    setLoading(true);
    setData(null);
    setError(null);
    setVerifyResult(null);
    setHashInput('');
    try {
      const ev = await authApi.getDrawEventByRaffle(id);
      const snapshot = ev.snapshots?.[0] ?? null;
      if (!snapshot) {
        setError('No snapshot found for this raffle. The pre-draw snapshot may not have been taken yet.');
        return;
      }
      let result: PublicDrawResult | null = null;
      try { result = await authApi.getPublicResult(id); } catch { /* not yet published */ }
      setData({ snapshot, result });
    } catch {
      setError('Raffle not found or no draw event exists for this ID.');
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    if (!data || !hashInput.trim()) return;
    setVerifying(true);
    try {
      const res = await authApi.verifySnapshot(data.snapshot.id, hashInput.trim());
      setVerifyResult(res);
    } catch { setVerifyResult({ match: false }); }
    finally { setVerifying(false); }
  }

  return (
    <div className="min-h-screen bg-dark-900 pt-[var(--nav-height)]">
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-8">

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8 text-brand-500" />
          </div>
          <h1 className="text-3xl font-black text-white">Verify a Draw Snapshot</h1>
          <p className="text-dark-100 text-sm leading-relaxed max-w-md mx-auto">
            Enter a Raffle ID to retrieve its pre-draw ticket pool snapshot. Paste any SHA-256 hash to confirm it matches the recorded pool — proving the ticket list was not altered before the draw.
          </p>
          <Link href="/trust" className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors">
            How does verification work? <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {/* Lookup */}
        <div className="card p-6 space-y-4">
          <label className="text-white text-sm font-semibold">Raffle ID</label>
          <div className="flex gap-2">
            <input
              value={raffleId}
              onChange={(e) => setRaffleId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && lookup()}
              placeholder="Paste raffle UUID…"
              className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <button
              onClick={() => lookup()}
              disabled={loading || !raffleId.trim()}
              className="px-4 py-2.5 text-sm font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Look up
            </button>
          </div>
          {error && (
            <p className="text-red-400 text-sm flex items-center gap-2">
              <XCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </p>
          )}
        </div>

        {/* Snapshot details + verifier */}
        {data && (
          <div className="card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Hash className="w-5 h-5 text-brand-400" />
              <h2 className="text-white font-bold">Pre-Draw Snapshot</h2>
              {data.result?.verificationStatus === 'VERIFIED' && (
                <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              {[
                { label: 'Tickets in pool', value: data.snapshot.ticketCount },
                { label: 'Participants',    value: data.snapshot.participantCount },
                { label: 'Snapshot taken',  value: formatDate(data.snapshot.createdAt) },
              ].map(({ label, value }) => (
                <div key={label} className="bg-dark-700 rounded-lg p-3">
                  <p className="text-dark-300 mb-1">{label}</p>
                  <p className="text-white font-bold">{value}</p>
                </div>
              ))}
            </div>

            {/* Recorded hash */}
            <div>
              <p className="text-dark-300 text-xs mb-1.5">Recorded SHA-256 hash (ticket pool)</p>
              <p className="font-mono text-[11px] text-brand-300 break-all bg-dark-700 rounded-lg px-3 py-2.5 select-all leading-relaxed">
                {data.snapshot.ticketPoolHash}
              </p>
            </div>

            {/* Download ticket list */}
            <div className="flex items-center justify-between">
              <p className="text-dark-300 text-xs">Download the ticket list to re-hash independently:</p>
              <button
                onClick={async () => {
                  const res = await authApi.getSnapshotTickets(data.snapshot.id);
                  const text = res.ticketIds.join('\n');
                  const blob = new Blob([text], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `bys-snapshot-${data.snapshot.id.slice(0, 8)}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-dark-700 hover:bg-dark-600 border border-dark-500 text-white rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> ticket-list.txt
              </button>
            </div>

            {/* Draw result (if published) */}
            {data.result && (
              <div className="border border-brand-500/20 bg-brand-500/5 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-brand-500" />
                  <span className="text-white font-bold text-sm">Draw Result</span>
                </div>
                {([
                  ['Raffle',         data.result.raffleTitle],
                  ['Winner',         data.result.winnerName],
                  ['Winning Ticket', `#${data.result.winningTicketNumber}`],
                  ['Drawn At',       formatDate(data.result.drawnAt)],
                  ['Auth Ref',       data.result.mechanicRef ?? '—'],
                ] as [string, string][]).map(([label, value]) => (
                  <div key={label} className="flex justify-between py-1 border-b border-dark-600 last:border-0">
                    <span className="text-dark-300">{label}</span>
                    <span className="text-white font-medium">{value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Hash verifier */}
            <div className="space-y-2">
              <p className="text-dark-200 text-xs">
                Paste a SHA-256 hash below to verify it matches the recorded ticket pool:
              </p>
              <div className="flex gap-2">
                <input
                  value={hashInput}
                  onChange={(e) => { setHashInput(e.target.value); setVerifyResult(null); }}
                  onKeyDown={(e) => e.key === 'Enter' && verify()}
                  placeholder="Paste SHA-256 hash to verify…"
                  className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-xs text-white font-mono placeholder-dark-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <button
                  onClick={verify}
                  disabled={verifying || !hashInput.trim()}
                  className="px-3 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
                </button>
              </div>
              {verifyResult && (
                <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg ${
                  verifyResult.match
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border border-red-500/20 text-red-400'
                }`}>
                  {verifyResult.match
                    ? <><ShieldCheck className="w-3.5 h-3.5" /> Hash matches — ticket pool is unmodified</>
                    : <><XCircle className="w-3.5 h-3.5" /> Hash does not match</>}
                </div>
              )}
            </div>
          </div>
        )}

        {/* How it works */}
        <div className="card p-5 space-y-3">
          <h3 className="text-white text-sm font-bold">How to verify independently</h3>
          <ol className="space-y-2">
            {[
              'Enter the Raffle ID from the raffle page or Arena.',
              'Copy the recorded SHA-256 hash shown above.',
              'After the draw, click "ticket-list.txt" above to download the exact ticket IDs used in the snapshot.',
              'Hash the ticket list yourself using any SHA-256 tool (e.g. sha256sum on Linux/macOS).',
              'Paste your computed hash above — it must match the recorded hash exactly.',
              'Confirm the winning ticket number appears in the verified list.',
            ].map((step, i) => (
              <li key={i} className="flex gap-3 text-xs text-dark-100">
                <span className="text-brand-500 font-black w-4 flex-shrink-0">{i + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="text-center">
          <Link href="/arena" className="text-sm text-brand-400 hover:text-brand-300 transition-colors">
            ← Back to Draw Arena
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-dark-900 pt-[var(--nav-height)]" />}>
      <VerifyContent />
    </Suspense>
  );
}
