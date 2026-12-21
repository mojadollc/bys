'use client';
import { TourEngine, type TourStep } from './TourEngine';

export const ADMIN_TOUR_KEY = 'bys_admin_tour_v1';

const STEPS: TourStep[] = [
  {
    title: 'Welcome to MyLuckyWheels Admin 👋',
    body: 'This quick tour will walk you through every section of the admin console. Use the arrow keys or buttons to navigate. Press Escape to skip.',
    placement: 'bottom',
  },
  {
    target: 'a[href="/admin"]',
    title: 'Overview Dashboard',
    body: 'Your command center — live stats on total users, orders, revenue, and open fraud flags. Everything updates in real time.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/users"]',
    title: 'User Management',
    body: 'Search, view, and manage all registered users. Click any row to see their full profile, order history, tickets, IP location, and fraud flags. You can promote to Admin, revoke sessions, or adjust reward points.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/orders"]',
    title: 'Orders',
    body: 'View all ticket purchase orders. Filter by status (PENDING, PAID, FAILED, REFUNDED). Click Refund on any PAID order to issue a refund — the slot is automatically released back to the pool.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/discounts"]',
    title: 'Multi-Ticket Discounts',
    body: 'Create discount rules that reward customers who buy multiple tickets at once. Set a minimum ticket count, then choose a fixed ₱ amount off or a percentage off the subtotal. Rules can be scoped to a specific raffle or apply to all.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/sub-admins"]',
    title: 'Sub-Admins',
    body: 'Grant limited admin access to trusted team members. Search for any registered user, then check exactly which sections they can access. Sub-admins only see the pages you enable — nothing else.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/raffles"]',
    title: 'Raffles',
    body: 'Create and manage raffle events. Set the title, prize, ticket price, total slots, and draw date. Set status to ACTIVE to open ticket sales. DRAFT raffles are hidden from the public.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/vehicles"]',
    title: 'Vehicles',
    body: 'Add vehicles as prizes. Upload photos, set specs (make, model, year, condition, price), and link to a raffle. Inactive vehicles are hidden from the public vehicles page.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/campaigns"]',
    title: 'Campaigns',
    body: 'Create promotional banners shown on the homepage. Set a title, image, call-to-action button, and status. ACTIVE campaigns appear immediately on the site.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/events"]',
    title: 'Events',
    body: 'Manage public events (showcases, VIP nights, community events). Published events appear on the Events page. You can feature an event to highlight it at the top.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/winner-stories"]',
    title: 'Winner Stories',
    body: 'Add testimonials from past winners. Upload a photo, quote, and car name. Published stories appear on the homepage trust section to build credibility with new customers.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/arena"]',
    title: 'Draw Arena',
    body: 'The live draw control room. Create a draw event, satisfy 3 gates (Legal Auth + Witness + Snapshot), then go live. Pick and reveal winners one prize at a time on a public screen.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/fraud"]',
    title: 'Fraud Queue',
    body: 'Auto-flagged suspicious orders appear here. Review each flag — Resolve if it\'s a real issue, Dismiss if it\'s a false positive. All decisions are logged in the audit trail.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/audit"]',
    title: 'Audit Log',
    body: 'Every admin action is permanently recorded here — role changes, refunds, draw executions, reward adjustments. Read-only and tamper-proof.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/settings"]',
    title: 'Settings',
    body: 'Configure payment gateway (HitPay/Stripe/Mock), Cloudflare R2 storage, Firebase OTP, and your admin profile. Changes to env vars restart the API automatically.',
    placement: 'right',
  },
  {
    target: 'a[href="/admin/help"]',
    title: 'Knowledge Base',
    body: 'Detailed how-to guides for every section. You can also restart this tour anytime from the Knowledge Base page.',
    placement: 'right',
  },
  {
    title: "You're all set! 🎉",
    body: 'You now know your way around the MyLuckyWheels Admin Console. The Knowledge Base has detailed guides for every section. Good luck with your raffles!',
  },
];

export function AdminTour() {
  return <TourEngine steps={STEPS} storageKey={ADMIN_TOUR_KEY} />;
}
