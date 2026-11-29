'use client';
import { useEffect, useState } from 'react';
import { Trophy, FileText, Phone, Mail, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { authApi, type WinnerClaim } from '@/lib/auth/api';
import { formatDate } from '@/lib/utils';

const STATUS_STYLES: Record<string, { color: string; icon: React.ReactNode }> = {
  PENDING:      { color: 'text-amber-400',   icon: <Clock className="w-4 h-4" /> },
  UNDER_REVIEW: { color: 'text-blue-400',    icon: <Clock className="w-4 h-4" /> },
  APPROVED:     { color: 'text-emerald-400', icon: <CheckCircle2 className="w-4 h-4" /> },
  REJECTED:     { color: 'text-red-400',     icon: <XCircle className="w-4 h-4" /> },
};

export default function ClaimsPage() {
  const [claim, setClaim] = useState<WinnerClaim | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    drawId: '', fullName: '', contactEmail: '', contactPhone: '', idDocRef: '', notes: '',
  });

  useEffect(() => {
    authApi.getMyClaim()
      .then(setClaim)
      .catch(() => setClaim(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await authApi.submitClaim(form);
      setClaim(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-brand-500 animate-spin" /></div>;
  }

  if (claim) {
    const style = STATUS_STYLES[claim.status] ?? STATUS_STYLES.PENDING;
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-brand-500" />
          <h1 className="text-2xl font-black text-white">Your Claim</h1>
        </div>

        <div className="card p-6 space-y-4">
          <div className={`flex items-center gap-2 font-semibold ${style.color}`}>
            {style.icon} {claim.status.replace('_', ' ')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {[
              ['Raffle',        claim.draw?.raffle?.title ?? '—'],
              ['Full Name',     claim.fullName],
              ['Email',         claim.contactEmail],
              ['Phone',         claim.contactPhone],
              ['ID Reference',  claim.idDocRef],
              ['Submitted',     formatDate(claim.createdAt)],
              ...(claim.reviewNote ? [['Review Note', claim.reviewNote]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-1.5 border-b border-dark-600 last:border-0">
                <span className="text-dark-200">{label}</span>
                <span className="text-white font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="w-6 h-6 text-brand-500" />
        <h1 className="text-2xl font-black text-white">Submit Your Claim</h1>
      </div>
      <p className="text-dark-100 text-sm">
        If you have won a draw, submit your claim below. Ensure your details match your government-issued ID.
      </p>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {[
          { name: 'drawId',        label: 'Draw ID',          icon: FileText, placeholder: 'Paste the draw ID from your notification' },
          { name: 'fullName',      label: 'Full Legal Name',  icon: FileText, placeholder: 'As per your ID' },
          { name: 'contactEmail',  label: 'Contact Email',    icon: Mail,     placeholder: 'your@email.com' },
          { name: 'contactPhone',  label: 'Contact Phone',    icon: Phone,    placeholder: '+65 9000 0000' },
          { name: 'idDocRef',      label: 'ID Document Ref',  icon: FileText, placeholder: 'NRIC / Passport number' },
        ].map(({ name, label, icon: Icon, placeholder }) => (
          <div key={name}>
            <label className="block text-sm font-medium text-dark-100 mb-1">{label}</label>
            <div className="relative">
              <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input
                required
                value={form[name as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
                placeholder={placeholder}
                className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-10 pr-4 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
        ))}

        <div>
          <label className="block text-sm font-medium text-dark-100 mb-1">Notes (optional)</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            rows={3}
            className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500 resize-none"
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full btn-primary py-3 flex items-center justify-center gap-2"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />}
          Submit Claim
        </button>
      </form>
    </div>
  );
}
