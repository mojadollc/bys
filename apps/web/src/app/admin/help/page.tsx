'use client';
import { useState } from 'react';
import {
  BookOpen, Tag, Car, Megaphone, Radio, Users, ShoppingBag,
  AlertTriangle, ScrollText, Settings, ChevronDown, ChevronUp, Cloud, CreditCard,
  PlayCircle,
} from 'lucide-react';
import { resetTour, TourEngine } from '@/components/tour/TourEngine';
import { ADMIN_TOUR_KEY } from '@/components/tour/AdminTour';
import { AdminTour } from '@/components/tour/AdminTour';

interface Topic {
  icon: React.ElementType;
  title: string;
  color: string;
  steps: { heading: string; body: string }[];
}

const TOPICS: Topic[] = [
  {
    icon: Tag, title: 'Raffles', color: 'text-indigo-600 bg-indigo-50',
    steps: [
      { heading: 'Create a Raffle', body: 'Go to Raffles → New Raffle. Fill in the title, prize description, ticket price (₱), total slots, and draw date. Set Status to "Active" so it appears publicly and accepts ticket purchases. Draft raffles are hidden from users.' },
      { heading: 'Edit a Raffle', body: 'Click the pencil icon on any raffle row. You can update all fields including status. Change status to "Completed" after the draw is done, or "Cancelled" to close it early.' },
      { heading: 'Raffle Statuses', body: 'DRAFT — hidden from public. ACTIVE — visible, tickets can be purchased. COMPLETED — draw done, no more purchases. CANCELLED — closed early.' },
      { heading: 'Slot Progress', body: 'The table shows sold/total slots with a progress bar. Once all slots are sold the raffle is full and no more purchases are accepted.' },
    ],
  },
  {
    icon: Radio, title: 'Draw Arena', color: 'text-red-600 bg-red-50',
    steps: [
      { heading: 'Create a Draw Event', body: 'Click "Create Draw Event". Select the raffle from the dropdown (only raffles you created appear here). Set a title, optional description, scheduled date/time, and optional YouTube Live video ID for the live stream.' },
      { heading: '3 Gates Before Draw', body: 'Before executing a draw, three gates must be satisfied: (1) Legal Authorization recorded, (2) At least one approved witness, (3) Ticket pool snapshot taken. The gate status panel shows green/amber for each.' },
      { heading: 'Take a Snapshot', body: 'Click "Take Snapshot" inside the event panel. This locks the ticket pool hash — a cryptographic proof of all tickets at that moment. Take it as close to draw time as possible.' },
      { heading: 'Add & Approve Witnesses', body: 'Enter a witness name and role (e.g. "Juan dela Cruz — Legal Counsel") and click Add. Then click Approve next to their name. At least one approved witness is required.' },
      { heading: 'Record Legal Authorization', body: 'Enter a legal auth reference (e.g. AUTH-2025-001) and a description of the draw mechanic. This is the legal record of how the winner is selected.' },
      { heading: 'Execute Draw', body: 'Once all 3 gates are green, click "Execute Draw" and confirm. The system randomly selects a winner from confirmed ticket holders. This is irreversible.' },
      { heading: 'Winner Claims', body: 'Switch to the Claims tab. Winners submit their claim with ID details. Review each claim — Approve if ID matches, Reject if not.' },
    ],
  },
  {
    icon: Car, title: 'Vehicles', color: 'text-emerald-600 bg-emerald-50',
    steps: [
      { heading: 'Add a Vehicle', body: 'Click "Add Vehicle". Fill in make, model, year, trim, condition (New/Used/Certified), price in ₱, and description. Upload an image by dragging a file onto the upload zone or clicking it.' },
      { heading: 'Upload Images', body: 'Images are stored on Cloudflare R2. Drag & drop or click the upload zone. Supported formats: JPG, PNG, WebP up to 10 MB. You can also paste a direct URL in the fallback field.' },
      { heading: 'Toggle Active/Inactive', body: 'Click the Active/Inactive badge in the table to toggle visibility. Inactive vehicles are hidden from the public vehicles page.' },
      { heading: 'Link to Raffle', body: 'Set the raffleId field when editing a vehicle to associate it with a specific raffle. This shows the vehicle as the prize on the raffle page.' },
    ],
  },
  {
    icon: Megaphone, title: 'Campaigns', color: 'text-orange-600 bg-orange-50',
    steps: [
      { heading: 'Create a Campaign', body: 'Click "New Campaign". Fill in title, subtitle, description, upload a banner image, and set the CTA label and URL (e.g. "Join Now" → /raffles).' },
      { heading: 'Campaign Statuses', body: 'DRAFT — not shown publicly. ACTIVE — displayed on the homepage hero/campaigns section. ENDED — archived.' },
      { heading: 'Cycle Status', body: 'Click the "Cycle" button to rotate through DRAFT → ACTIVE → ENDED quickly without opening the edit modal.' },
    ],
  },
  {
    icon: Users, title: 'Users', color: 'text-violet-600 bg-violet-50',
    steps: [
      { heading: 'Search Users', body: 'Use the search box to find users by name or email. Results are limited to 200.' },
      { heading: 'Change Role', body: 'Click a user row to expand details. Use the Role dropdown to promote to ADMIN or demote to USER. This takes effect immediately.' },
      { heading: 'Ban a User', body: 'Click "Ban" to revoke all active sessions. The user is logged out everywhere. Their account is not deleted — they can still log in but all tokens are invalidated.' },
      { heading: 'Reward Points', body: 'Credit or debit reward points manually with a description. All adjustments are logged in the audit trail.' },
    ],
  },
  {
    icon: ShoppingBag, title: 'Orders', color: 'text-blue-600 bg-blue-50',
    steps: [
      { heading: 'Filter by Status', body: 'Use the status filter to view PENDING, PAID, FAILED, REFUNDED, or CANCELLED orders.' },
      { heading: 'Issue a Refund', body: 'Click "Refund" on any PAID order. Enter a reason. The slot is released back to available and the user is notified. Only PAID orders can be refunded.' },
    ],
  },
  {
    icon: AlertTriangle, title: 'Fraud Queue', color: 'text-red-600 bg-red-50',
    steps: [
      { heading: 'Reviewing Flags', body: 'Fraud flags are auto-generated when a user places multiple orders in a short window (velocity check). Review each flag and either resolve with a note or dismiss it.' },
      { heading: 'Resolve vs Dismiss', body: 'Resolve — confirms the flag is a real issue (triggers further action). Dismiss — marks it as a false positive and clears it from the queue.' },
    ],
  },
  {
    icon: ScrollText, title: 'Audit Log', color: 'text-slate-600 bg-slate-100',
    steps: [
      { heading: 'What is logged', body: 'Every admin action is recorded: user role changes, bans, refunds, reward adjustments, vehicle/campaign/raffle changes, draw executions. Each entry shows the admin, IP address, before/after state, and timestamp.' },
      { heading: 'Read-only', body: 'The audit log cannot be edited or deleted. It is the permanent record of all admin activity.' },
    ],
  },
  {
    icon: Cloud, title: 'Cloudflare R2 Storage', color: 'text-sky-600 bg-sky-50',
    steps: [
      { heading: 'Setup', body: 'Go to Settings → Cloudflare R2. Follow the 5-step setup: create bucket, enable public access, create API token, add env vars to /opt/bys/.env, restart the api container.' },
      { heading: 'Env vars required', body: 'R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL. All 5 must be set or image uploads will fail with a 500 error.' },
    ],
  },
  {
    icon: CreditCard, title: 'Payment Gateway', color: 'text-green-600 bg-green-50',
    steps: [
      { heading: 'Current provider', body: 'The platform uses a Mock payment provider by default — no real money moves. To activate a real provider set PAYMENT_PROVIDER=hitpay or PAYMENT_PROVIDER=stripe in /opt/bys/.env.' },
      { heading: 'Webhook URL', body: 'Copy the webhook URL from Settings → Payment Gateway and paste it into your provider\'s dashboard. The URL is: https://bys.beegoo.app/api/orders/webhook/mock' },
      { heading: 'HitPay setup', body: 'Set HITPAY_API_KEY and HITPAY_WEBHOOK_SALT in .env. Restart the api container. Register the webhook URL in your HitPay dashboard under Settings → Payment Gateway.' },
      { heading: 'Stripe setup', body: 'Set STRIPE_SECRET_KEY (sk_live_... or sk_test_...) and STRIPE_WEBHOOK_SECRET (whsec_...) in .env. Register the webhook URL in Stripe Dashboard → Webhooks.' },
    ],
  },
  {
    icon: Settings, title: 'Settings', color: 'text-slate-600 bg-slate-100',
    steps: [
      { heading: 'Admin Profile', body: 'Update your display name and phone number. Email cannot be changed — contact your server admin if needed.' },
      { heading: 'Change Password', body: 'Enter your current password, then new password (min 8 characters). You will be automatically signed out after a successful change.' },
      { heading: 'Email Verification', body: 'If your email shows as unverified, click "Resend Verification" to get a new verification email.' },
    ],
  },
];

function TopicCard({ topic }: { topic: Topic }) {
  const [open, setOpen] = useState(false);
  const Icon = topic.icon;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${topic.color}`}>
            <Icon className="w-4 h-4" />
          </div>
          <span className="font-semibold text-slate-900">{topic.title}</span>
          <span className="text-xs text-slate-400">{topic.steps.length} topics</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="border-t border-slate-100 divide-y divide-slate-50">
          {topic.steps.map(({ heading, body }) => (
            <div key={heading} className="px-5 py-4">
              <p className="text-sm font-semibold text-slate-900 mb-1">{heading}</p>
              <p className="text-sm text-slate-500 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminHelpPage() {
  const [showTour, setShowTour] = useState(false);

  function restartTour() {
    resetTour(ADMIN_TOUR_KEY);
    setShowTour(true);
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
            <p className="text-sm text-slate-500">How to use every section of the MyLuckyWheels Admin Console</p>
          </div>
        </div>
        <button
          onClick={restartTour}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
        >
          <PlayCircle className="w-4 h-4" /> Restart Tour
        </button>
      </div>

      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-5 py-4 text-sm text-indigo-800">
        <strong>Quick start:</strong> Create a Raffle → Add a Vehicle → Create a Campaign → Schedule a Draw Event in the Arena → Execute the Draw → Review Winner Claims.
      </div>

      <div className="space-y-3">
        {TOPICS.map((t) => <TopicCard key={t.title} topic={t} />)}
      </div>

      {showTour && <AdminTour />}
    </div>
  );
}
