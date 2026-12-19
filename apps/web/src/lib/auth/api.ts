import { tokenStore, isTokenExpired } from './tokens';
import type { SlotCell, SlotReservation, Order } from '@bys/types';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { headers: initHeaders, ...rest } = init;
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...initHeaders },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? 'Request failed');
  }
  return res.json();
}

async function authFetchWithToken<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = tokenStore.getAccess();
  if (!token || isTokenExpired(token)) {
    const refresh = tokenStore.getRefresh();
    if (!refresh) throw new Error('Not authenticated');
    const data = await authFetch<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST', body: JSON.stringify({ refreshToken: refresh }),
    });
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    token = data.accessToken;
  }
  const { headers: initHeaders, ...rest } = init;
  return authFetch<T>(path, { ...rest, headers: { ...initHeaders, Authorization: `Bearer ${token}` } });
}

export const authApi = {
  resendVerificationEmail: () =>
    authFetchWithToken<{ message: string }>('/auth/resend-verification', { method: 'POST' }),

  register: (data: { email: string; name: string; password: string; referralCode?: string }) =>
    authFetch<{ user: AuthUser; accessToken: string; refreshToken: string; verifyToken: string }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  guestLogin: (data: { name: string; email?: string; phone?: string }) =>
    authFetch<{ user: AuthUser & { isGuest: boolean }; accessToken: string; refreshToken: string; isNewGuest: boolean }>('/auth/guest', { method: 'POST', body: JSON.stringify(data) }),

  upgradeGuest: (password: string) =>
    authFetchWithToken<{ user: AuthUser & { isGuest: boolean }; message: string }>('/auth/upgrade-guest', { method: 'POST', body: JSON.stringify({ password }) }),

  login: (data: { email: string; password: string }) =>
    authFetch<{ user: AuthUser; accessToken: string; refreshToken: string }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  logout: (refreshToken: string) =>
    authFetch('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),

  verifyEmail: (token: string) =>
    authFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),

  forgotPassword: (email: string) =>
    authFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (token: string, password: string) =>
    authFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),

  changePassword: (currentPassword: string, newPassword: string) =>
    authFetchWithToken('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),

  getProfile: () =>
    authFetchWithToken<AuthUser>('/users/me/profile'),

  updateProfile: (data: Partial<AuthUser>) =>
    authFetchWithToken<AuthUser>('/users/me/profile', { method: 'PATCH', body: JSON.stringify(data) }),

  updateSecurity: (data: { isTwoFactorEnabled?: boolean }) =>
    authFetchWithToken<AuthUser>('/users/me/security', { method: 'PATCH', body: JSON.stringify(data) }),

  getDashboard: () =>
    authFetchWithToken<DashboardSummary>('/users/me/dashboard'),

  getMyTickets: () =>
    authFetchWithToken<MyTicket[]>('/users/me/tickets'),

  getNotifications: () =>
    authFetchWithToken<AppNotification[]>('/notifications'),

  markNotificationRead: (id: string) =>
    authFetchWithToken(`/notifications/${id}/read`, { method: 'PATCH' }),

  markAllNotificationsRead: () =>
    authFetchWithToken('/notifications/read-all', { method: 'PATCH' }),

  deleteNotification: (id: string) =>
    authFetchWithToken(`/notifications/${id}`, { method: 'DELETE' }),

  getMyReferrals: () =>
    authFetchWithToken<ReferralData>('/referrals/my'),

  getMyRewards: () =>
    authFetchWithToken<Reward[]>('/referrals/rewards'),

  getRewardSummary: () =>
    authFetchWithToken<RewardSummary>('/referrals/rewards/summary'),

  getMyReferralLink: () =>
    authFetchWithToken<ReferralLink>('/referral-links/my'),

  // ── Slot grid ───────────────────────────────────────────────────────────────────

  getGrid: (raffleId: string) =>
    authFetch<SlotCell[]>(`/slots/grid/${raffleId}`),

  getGridAuthed: (raffleId: string) =>
    authFetchWithToken<SlotCell[]>(`/slots/grid/${raffleId}`),

  reserveSlot: (raffleId: string, slotNumber: number) =>
    authFetchWithToken<{ reservation: SlotReservation; expiresAt: string }>('/slots/reserve', {
      method: 'POST', body: JSON.stringify({ raffleId, slotNumber }),
    }),

  reserveMany: (raffleId: string, slotNumbers: number[]) =>
    authFetchWithToken<{ reserved: number[]; failed: number[] }>('/slots/reserve-many', {
      method: 'POST', body: JSON.stringify({ raffleId, slotNumbers }),
    }),

  confirmSlot: (raffleId: string, slotNumber: number) =>
    authFetchWithToken<SlotReservation>('/slots/confirm', {
      method: 'POST', body: JSON.stringify({ raffleId, slotNumber }),
    }),

  releaseSlot: (raffleId: string, slotNumber: number) =>
    authFetchWithToken<{ message: string }>('/slots/release', {
      method: 'DELETE', body: JSON.stringify({ raffleId, slotNumber }),
    }),

  getMyReservations: (raffleId: string) =>
    authFetchWithToken<SlotReservation[]>(`/slots/my/${raffleId}`),

  // ── Orders ──────────────────────────────────────────────────────────────────

  getOrderFees: () =>
    authFetch<{ feePercent: number; feeFixedCents: number }>('/orders/fees'),

  getDiscounts: () =>
    authFetch<DiscountRule[]>('/orders/discounts'),

  createOrder: (raffleId: string, slotNumbers: number[], idempotencyKey: string) =>
    authFetchWithToken<{ orders: Order[]; subtotalCents: number; feeCents: number; grandTotalCents: number; paymentUrl: string | null }>('/orders', {
      method: 'POST', body: JSON.stringify({ raffleId, slotNumbers, idempotencyKey }),
    }),

  getOrder: (orderId: string) =>
    authFetchWithToken<Order>(`/orders/${orderId}`),

  getMyOrders: () =>
    authFetchWithToken<Order[]>('/orders/my/history'),

  getPaymentUrl: (orderId: string) =>
    authFetchWithToken<{ paymentUrl: string | null }>(`/orders/${orderId}/payment-url`, { method: 'POST' }),

  refundOrder: (orderId: string, reason?: string) =>
    authFetchWithToken('/orders/refund', {
      method: 'POST', body: JSON.stringify({ orderId, reason }),
    }),

  triggerMockWebhook: (orderId: string, amountCents: number, secret: string) => {
    const payload = JSON.stringify({ orderId, status: 'SUCCEEDED', providerRef: `mock_ch_${orderId.slice(0, 8)}`, amountCents });
    const { createHmac } = require('crypto') as typeof import('crypto');
    const sig = createHmac('sha256', secret).update(payload).digest('hex');
    return authFetch('/orders/webhook/mock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-mock-signature': sig },
      body: payload,
    });
  },

  // ── Arena (public) ───────────────────────────────────────────────────────────────────

  listDrawEvents: () =>
    authFetch<DrawEvent[]>('/arena/events'),

  getArenaDemoMode: () =>
    authFetch<{ enabled: boolean }>('/arena/demo-mode'),

  getDrawEventByRaffle: (raffleId: string) =>
    authFetch<DrawEvent>(`/arena/events/raffle/${raffleId}`),

  getDrawEvent: (id: string) =>
    authFetch<DrawEvent>(`/arena/events/${id}`),

  getLiveDrawState: (drawEventId: string) =>
    authFetch<LiveDrawState>(`/arena/events/${drawEventId}/live-draw`),

  getActivityLog: (drawEventId: string) =>
    authFetch<ActivityLog>(`/arena/events/${drawEventId}/activity-log`),

  getDrawHistory: (drawEventId: string) =>
    authFetch<DrawHistory>(`/arena/events/${drawEventId}/history`),

  getPublicResult: (raffleId: string) =>
    authFetch<PublicDrawResult>(`/arena/results/${raffleId}`),

  verifySnapshot: (snapshotId: string, hash: string) =>
    authFetch<{ match: boolean; recorded: string }>(`/arena/snapshots/${snapshotId}/verify?hash=${encodeURIComponent(hash)}`),

  getSnapshotTickets: (snapshotId: string) =>
    authFetch<{ id: string; ticketPoolHash: string; ticketCount: number; ticketIds: string[]; createdAt: string }>(`/arena/snapshots/${snapshotId}/tickets`),

  // ── Arena (authenticated user) ────────────────────────────────────────────────────────

  submitClaim: (data: { drawId: string; fullName: string; contactEmail: string; contactPhone: string; idDocRef: string; notes?: string }) =>
    authFetchWithToken<WinnerClaim>('/arena/claims', { method: 'POST', body: JSON.stringify(data) }),

  getMyClaim: () =>
    authFetchWithToken<WinnerClaim | null>('/arena/claims/mine'),

  // ── Firebase OTP ───────────────────────────────────────────────────────────────────────────────

  verifyFirebaseEmail: (idToken: string) =>
    authFetchWithToken<{ message: string }>('/auth/firebase/verify-email', {
      method: 'POST', body: JSON.stringify({ idToken }),
    }),

  verifyFirebasePhone: (idToken: string, phone: string) =>
    authFetchWithToken<{ message: string }>('/auth/firebase/verify-phone', {
      method: 'POST', body: JSON.stringify({ idToken, phone }),
    }),

  getFirebaseStatus: () =>
    authFetchWithToken<{ configured: boolean; projectId: string | null }>('/auth/firebase/status'),

  // ── Phone + PIN ──────────────────────────────────────────────────────────────

  checkPhone: (phone: string) =>
    authFetch<{ requiresOtp: boolean; hasPin: boolean }>('/auth/phone/check', {
      method: 'POST', body: JSON.stringify({ phone }),
    }),

  verifyPhoneOtp: (idToken: string, name: string, referralCode?: string) =>
    authFetch<{ user: AuthUser; accessToken: string; refreshToken: string; isNew: boolean }>('/auth/phone/verify-otp', {
      method: 'POST', body: JSON.stringify({ idToken, name, referralCode }),
    }),

  pinLogin: (phone: string, pin: string) =>
    authFetch<{ user: AuthUser; accessToken: string; refreshToken: string }>('/auth/phone/login', {
      method: 'POST', body: JSON.stringify({ phone, pin }),
    }),

  setPin: (pin: string) =>
    authFetchWithToken<{ message: string }>('/auth/phone/set-pin', {
      method: 'POST', body: JSON.stringify({ pin }),
    }),

  resetPin: (idToken: string, newPin: string) =>
    authFetch<{ message: string }>('/auth/phone/reset-pin', {
      method: 'POST', body: JSON.stringify({ idToken, newPin }),
    }),

  saveFcmToken: (token: string, userAgent?: string) =>
    authFetchWithToken<{ message: string }>('/auth/fcm/token', {
      method: 'POST', body: JSON.stringify({ token, userAgent }),
    }),
};

// ─── Types ────────────────────────────────────────────────────────────────────

export type { SlotCell, SlotReservation, Order } from '@bys/types';

export interface DiscountRule {
  id: string;
  raffleId: string | null;
  minTickets: number;
  discountType: 'FIXED' | 'PERCENT';
  discountValue: number;
  label: string;
  isActive: boolean;
}

export interface AuthUser {
  id: string;
  email: string | null;
  name: string;
  role: 'USER' | 'SUB_ADMIN' | 'ADMIN';
  phone: string | null;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isTwoFactorEnabled: boolean;
  isGuest?: boolean;
  referralCode: string;
  rewardPoints: number;
  lastIp: string | null;
  lastCity: string | null;
  lastCountry: string | null;
  lastLatitude: number | null;
  lastLongitude: number | null;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  user: AuthUser;
  stats: {
    totalTickets: number;
    activeTickets: number;
    unreadNotifications: number;
    rewardPoints: number;
  };
}

export interface MyTicket {
  id: string;
  ticketNumber: number;
  status: string;
  purchasedAt: string | null;
  createdAt: string;
  raffle: {
    id: string;
    title: string;
    status: string;
    drawDate: string;
    prizeDescription: string;
  };
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface ReferralData {
  referrals: Array<{ id: string; referred: { id: string; name: string; email: string; createdAt: string }; createdAt: string }>;
  referralCode: string;
  totalPoints: number;
}

export interface Reward {
  id: string;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

export interface RewardSummary {
  totalPoints: number;
  byType: Record<string, number>;
  recentRewards: Reward[];
}

// ─── Arena ───────────────────────────────────────────────────────────────────

export type DrawEventStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';
export type WitnessStatus = 'PENDING' | 'APPROVED' | 'DECLINED';
export type DrawVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'DISPUTED';
export type ClaimStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export interface DrawEvent {
  id: string;
  raffleId: string;
  title: string;
  description: string;
  youtubeVideoId: string | null;
  scheduledAt: string;
  status: DrawEventStatus;
  liveStartedAt: string | null;
  completedAt: string | null;
  raffle?: { id: string; title: string; status: string; soldTickets: number; maxTickets: number; drawDate?: string };
  mechanic?: DrawMechanic | null;
  witnesses?: WitnessApproval[];
  snapshots?: DrawSnapshot[];
  _count?: { snapshots: number };
  createdAt: string;
}

export interface DrawSnapshot {
  id: string;
  drawEventId: string;
  raffleId: string;
  ticketCount: number;
  participantCount: number;
  ticketPoolHash: string;
  takenById: string;
  createdAt: string;
}

export interface WitnessApproval {
  id: string;
  drawEventId: string;
  witnessName: string;
  witnessRole: string;
  signatureHash: string;
  status: WitnessStatus;
  approvedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface DrawMechanic {
  id: string;
  drawEventId: string;
  legalAuthRef: string;
  mechanicDesc: string;
  approvedById: string;
  approvedAt: string;
}

export interface PublicDrawResult {
  raffleId: string;
  raffleTitle: string;
  prizeDescription: string;
  winnerName: string;
  winningTicketNumber: number;
  drawnAt: string;
  resultPublishedAt: string;
  verificationStatus: DrawVerificationStatus;
  mechanicRef: string | null;
}

export interface WinnerClaim {
  id: string;
  drawId: string;
  userId: string;
  fullName: string;
  contactEmail: string;
  contactPhone: string;
  idDocRef: string;
  notes: string | null;
  status: ClaimStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  draw?: { raffle?: { id: string; title: string } };
}

export interface LiveDrawState {
  drawEventId: string;
  status: string;
  raffleTitle: string;
  prizes: Array<{ label: string }>;
  raffle?: { soldTickets: number; maxTickets?: number };
  snapshot?: {
    ticketCount: number;
    participantCount: number;
    ticketPoolHash: string;
    createdAt: string;
  } | null;
  ticketNumbers?: number[]; // Actual PAID ticket numbers for roulette wheel
  scrambleStartedAt: string | null;
  scrambleDurationSec: number | null;
  scrambleActive: boolean;
  picks: Array<{
    prizeIndex: number;
    prizeLabel: string;
    isRevealed: boolean;
    ticketNumber: number | null;
    winnerName: string | null;
    revealedAt: string | null;
    pickedAt?: string;
    eligibleCount?: number;
    shuffleHash?: string;
    shuffleHashFormat?: 'unavailable' | 'legacy-ticket-id-sequence' | 'ordered-ticket-number-sequence-v1';
    shuffledTicketNumbers?: number[];
    wheelPhase: 'spinning' | 'stopped' | 'revealed';
  }>;
}

export interface ActivityLogEntry {
  seq: number;
  at: string;
  type: string;
  label: string;
  detail: string;
  proof: string | null;
}

export interface ActivityLog {
  drawEventId: string;
  raffleTitle: string;
  status: string;
  entries: ActivityLogEntry[];
}

export interface DrawHistoryPrize {
  prizeIndex: number;
  prizeLabel: string;
  pick: {
    id: string;
    ticketNumber: number | null;
    winnerName: string | null;
    winnerId: string | null;
    isRevealed: boolean;
    pickedAt: string;
    revealedAt: string | null;
    eligibleCount: number | null;
    shuffleHash: string | null;
    idempotencyKey: string | null;
  } | null;
}

export interface DrawHistory {
  drawEventId: string;
  raffleId: string;
  raffleTitle: string;
  status: string;
  scheduledAt: string;
  liveStartedAt: string | null;
  completedAt: string | null;
  snapshot: { id: string; ticketCount: number; participantCount: number; ticketPoolHash: string; createdAt: string } | null;
  mechanic: { legalAuthRef: string; mechanicDesc: string; approvedAt: string } | null;
  witnesses: Array<{ id: string; witnessName: string; witnessRole: string; status: string; approvedAt: string | null; signatureHash: string; notes: string | null; createdAt: string }>;
  prizes: DrawHistoryPrize[];
  raffle?: { id: string; title: string; prizes?: Array<{ label: string }> };
}

export interface ReferralLink {
  id: string;
  userId: string;
  slug: string;
  clicks: number;
  conversions: number;
  url: string;
  qrDataUrl: string;
  createdAt: string;
}
