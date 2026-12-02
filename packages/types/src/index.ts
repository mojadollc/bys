// ─── Raffle ──────────────────────────────────────────────────────────────────

export type RaffleStatus = 'DRAFT' | 'ACTIVE' | 'DRAWING' | 'COMPLETED' | 'CANCELLED';

export interface RaffleMechanic {
  step: string;
  title: string;
  description: string;
}

export interface RafflePrize {
  tier: 'grand' | '1st' | '2nd' | '3rd' | 'consolation';
  label: string;
  description?: string;
  imageUrl?: string;
}

export interface Raffle {
  id: string;
  title: string;
  description: string;
  prizeDescription: string;
  imageUrl: string;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  status: RaffleStatus;
  drawDate: string;
  mechanics: RaffleMechanic[];
  prizes: RafflePrize[];
  createdAt: string;
  updatedAt: string;
}

// ─── Ticket ───────────────────────────────────────────────────────────────────

export type TicketStatus = 'RESERVED' | 'PAID' | 'CANCELLED';

export interface Ticket {
  id: string;
  ticketNumber: number;
  raffleId: string;
  userId: string;
  status: TicketStatus;
  purchasedAt: string | null;
  createdAt: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

// ─── Draw ─────────────────────────────────────────────────────────────────────

export interface Draw {
  id: string;
  raffleId: string;
  winningTicketId: string;
  winnerId: string;
  drawnAt: string;
}

// ─── Vehicle ──────────────────────────────────────────────────────────────────

export type VehicleCondition = 'NEW' | 'USED' | 'CERTIFIED';
export type VehicleCategory = 'SEDAN' | 'SUV' | 'TRUCK' | 'SPORTS' | 'LUXURY' | 'ELECTRIC' | 'VAN';

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  category: VehicleCategory;
  condition: VehicleCondition;
  price: number;
  mileage: number;
  color: string;
  fuelType: string;
  transmission: string;
  engine: string;
  seats: number;
  description: string;
  features: string[];
  images: string[];
  badge?: string;
  raffleId?: string;
  inStock: boolean;
  createdAt: string;
}

// ─── Campaign ─────────────────────────────────────────────────────────────────

export type CampaignStatus = 'UPCOMING' | 'ACTIVE' | 'ENDED';

export interface Campaign {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  status: CampaignStatus;
  endsAt?: string;
  badge?: string;
}

// ─── Event ────────────────────────────────────────────────────────────────────

export interface Event {
  id: string;
  title: string;
  description: string;
  location: string;
  address: string;
  date: string;
  time: string;
  image: string;
  category: string;
  isFeatured: boolean;
  registrationUrl?: string;
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

// ─── Trust / Stats ────────────────────────────────────────────────────────────

export interface TrustStat {
  label: string;
  value: string;
  icon: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  avatar: string;
  rating: number;
  text: string;
  vehicle?: string;
  date: string;
}

// ─── API Responses ────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface HealthCheck {
  status: 'ok' | 'error';
  timestamp: string;
  services: {
    database: 'ok' | 'error';
    redis: 'ok' | 'error';
  };
}

// ─── Slot Grid ───────────────────────────────────────────────────────────────

export type SlotState = 'AVAILABLE' | 'RESERVED' | 'CONFIRMED' | 'EXPIRED' | 'MINE';

export interface SlotCell {
  slotNumber: number;
  state: SlotState;
  buyerInitial: string | null;
  expiresAt: string | null;
  isOwn: boolean;
}

export interface SlotReservation {
  id: string;
  raffleId: string;
  slotNumber: number;
  userId: string;
  state: SlotState;
  buyerInitial: string;
  expiresAt: string;
  confirmedAt: string | null;
  releasedAt: string | null;
  createdAt: string;
}

// ─── Contact ──────────────────────────────────────────────────────────────────

export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

// ─── Order / Payment ─────────────────────────────────────────────────────────

export type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';
export type RefundStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';

export interface PaymentAttempt {
  id: string;
  orderId: string;
  providerRef: string | null;
  status: PaymentStatus;
  amountCents: number;
  failureReason: string | null;
  createdAt: string;
}

export interface Refund {
  id: string;
  orderId: string;
  amountCents: number;
  reason: string;
  status: RefundStatus;
  providerRef: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  userId: string;
  raffleId: string;
  slotNumber: number;
  amountCents: number;
  feeCents: number | null;
  currency: string;
  status: OrderStatus;
  idempotencyKey: string;
  providerOrderId: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  raffle?: {
    id: string;
    title: string;
    status: string;
    drawDate: string;
    prizeDescription: string;
  };
  paymentAttempts?: PaymentAttempt[];
  refunds?: Refund[];
}
