import { tokenStore, isTokenExpired } from './tokens';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

// ── Refresh lock — prevents concurrent refresh calls consuming the same token ──
let refreshPromise: Promise<void> | null = null;

async function ensureFreshToken(): Promise<string> {
  let token = tokenStore.getAccess();
  if (token && !isTokenExpired(token)) return token;

  // If a refresh is already in flight, wait for it instead of firing another
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refresh = tokenStore.getRefresh();
      if (!refresh) throw new Error('Not authenticated');
      const data = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refresh }),
      }).then((r) => {
        if (!r.ok) throw new Error('Session expired — please log in again');
        return r.json();
      }) as { accessToken: string; refreshToken: string };
      tokenStore.setTokens(data.accessToken, data.refreshToken);
    })().finally(() => { refreshPromise = null; });
  }

  await refreshPromise;
  token = tokenStore.getAccess();
  if (!token) throw new Error('Not authenticated');
  return token;
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await ensureFreshToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init.headers },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error((err as { message?: string }).message ?? 'Request failed');
  }
  return res.json();
}

export const adminApi = {
  getEnvVars: () =>
    adminFetch<Record<string, string>>('/admin/env'),

  saveEnvVars: (vars: Record<string, string>) =>
    adminFetch<{ message: string }>('/admin/env', { method: 'POST', body: JSON.stringify(vars) }),

  restartApi: () =>
    adminFetch<{ message: string }>('/admin/env/restart', { method: 'POST' }),

  rebuildWeb: () =>
    adminFetch<{ message: string }>('/admin/env/rebuild-web', { method: 'POST' }),

  getDemoMode: () =>
    adminFetch<{ enabled: boolean }>('/admin/arena/demo-mode'),

  setDemoMode: (enabled: boolean) =>
    adminFetch<{ enabled: boolean }>('/admin/arena/demo-mode', { method: 'POST', body: JSON.stringify({ enabled }) }),

  uploadFiles: async (folder: string, files: File[]): Promise<string[]> => {
    const token = await ensureFreshToken();
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    const res = await fetch(`${BASE}/admin/upload?folder=${encodeURIComponent(folder)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error((err as { message?: string }).message ?? 'Upload failed');
    }
    const { urls } = await res.json() as { urls: string[] };
    return urls;
  },

  getStats:       () => adminFetch<AdminStats>('/admin/stats'),
  getAudit:       (limit = 100, offset = 0) => adminFetch<AuditEntry[]>(`/admin/audit?limit=${limit}&offset=${offset}`),

  listUsers:      (search?: string) => adminFetch<AdminUser[]>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getUser:        (id: string) => adminFetch<AdminUserDetail>(`/admin/users/${id}`),
  getIpLocation:  (id: string) => adminFetch<{ ip: string | null; location: IpLocation | null }>(`/admin/users/${id}/ip-location`),
  changeRole:     (id: string, role: 'USER' | 'ADMIN') => adminFetch(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  banUser:        (id: string) => adminFetch(`/admin/users/${id}/ban`, { method: 'POST' }),
  deleteUser:     (id: string) => adminFetch<{ message: string }>(`/admin/users/${id}`, { method: 'DELETE' }),
  getLedger:      (id: string) => adminFetch<RewardEntry[]>(`/admin/users/${id}/rewards`),
  creditReward:   (id: string, points: number, description: string) => adminFetch(`/admin/users/${id}/rewards/credit`, { method: 'POST', body: JSON.stringify({ points, description }) }),
  debitReward:    (id: string, points: number, description: string) => adminFetch(`/admin/users/${id}/rewards/debit`, { method: 'POST', body: JSON.stringify({ points, description }) }),

  listOrders:     (status?: string) => adminFetch<AdminOrder[]>(`/admin/orders${status ? `?status=${status}` : ''}`),
  adminRefund:    (id: string, reason: string) => adminFetch(`/admin/orders/${id}/refund`, { method: 'POST', body: JSON.stringify({ reason }) }),

  getArenaActivityLog: (id: string) =>
    adminFetch<{ entries: Array<{ seq: number; at: string; type: string; label: string; detail: string; proof: string | null }> }>(`/admin/arena/events/${id}/activity-log`),

  listRaffles:   () => adminFetch<AdminRaffle[]>('/raffles/admin/all'),
  createRaffle:  (data: Partial<AdminRaffle>) => adminFetch<AdminRaffle>('/raffles', { method: 'POST', body: JSON.stringify(data) }),
  updateRaffle:  (id: string, data: Partial<AdminRaffle>) => adminFetch<AdminRaffle>(`/raffles/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteRaffle:  (id: string) => adminFetch(`/raffles/${id}`, { method: 'DELETE' }),

  listVehicles:   () => adminFetch<AdminVehicle[]>('/admin/vehicles'),
  createVehicle:  (data: Partial<AdminVehicle>) => adminFetch<AdminVehicle>('/admin/vehicles', { method: 'POST', body: JSON.stringify(data) }),
  updateVehicle:  (id: string, data: Partial<AdminVehicle>) => adminFetch<AdminVehicle>(`/admin/vehicles/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteVehicle:  (id: string) => adminFetch(`/admin/vehicles/${id}`, { method: 'DELETE' }),

  listCampaigns:  () => adminFetch<AdminCampaign[]>('/admin/campaigns'),
  createCampaign: (data: Partial<AdminCampaign>) => adminFetch<AdminCampaign>('/admin/campaigns', { method: 'POST', body: JSON.stringify(data) }),
  updateCampaign: (id: string, data: Partial<AdminCampaign>) => adminFetch<AdminCampaign>(`/admin/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteCampaign: (id: string) => adminFetch(`/admin/campaigns/${id}`, { method: 'DELETE' }),

  listFlags:      (status?: string) => adminFetch<FraudFlag[]>(`/admin/fraud${status ? `?status=${status}` : ''}`),
  resolveFlag:    (id: string, note: string, dismiss: boolean) => adminFetch(`/admin/fraud/${id}/resolve`, { method: 'POST', body: JSON.stringify({ note, dismiss }) }),

  listReferralLinks: () => adminFetch<ReferralLinkAdmin[]>('/admin/referral-links'),

  // ── Support ────────────────────────────────────────────────────────────────
  listSupportConversations:  () => adminFetch<any[]>('/support/admin/conversations'),
  getSupportConversation:    (id: string) => adminFetch<any>(`/support/admin/conversations/${id}`),
  claimSupportConversation:  (id: string) => adminFetch<any>(`/support/admin/conversations/${id}/claim`, { method: 'POST' }),
  sendSupportMessage:        (id: string, body: string) => adminFetch<any>(`/support/admin/conversations/${id}/message`, { method: 'POST', body: JSON.stringify({ body }) }),
  closeSupportConversation:  (id: string) => adminFetch<any>(`/support/admin/conversations/${id}/close`, { method: 'POST' }),
  markSupportRead:           (id: string) => adminFetch<any>(`/support/admin/conversations/${id}/read`, { method: 'PATCH' }),
  getSupportUnread:          () => adminFetch<{ waiting: number; active: number; total: number }>('/support/admin/conversations/unread'),

  // ── Multi-ticket discounts ─────────────────────────────────────────────────
  listDiscounts:   () => adminFetch<DiscountRule[]>('/orders/discounts'),
  createDiscount:  (data: Omit<DiscountRule, 'id' | 'createdAt' | 'updatedAt' | 'raffle'>) => adminFetch<DiscountRule>('/orders/discounts', { method: 'POST', body: JSON.stringify(data) }),
  updateDiscount:  (id: string, data: Partial<DiscountRule>) => adminFetch<DiscountRule>(`/orders/discounts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteDiscount:  (id: string) => adminFetch(`/orders/discounts/${id}`, { method: 'DELETE' }),

  // ── Sub-admins ─────────────────────────────────────────────────────────────
  listSubAdmins:      () => adminFetch<SubAdminRecord[]>('/admin/sub-admins'),
  getMySubAdminPerms: () => adminFetch<{ permissions: string[] | null }>('/admin/sub-admins/me'),
  setSubAdmin:        (userId: string, permissions: string[]) => adminFetch<SubAdminRecord>('/admin/sub-admins', { method: 'POST', body: JSON.stringify({ userId, permissions }) }),
  removeSubAdmin:     (userId: string) => adminFetch(`/admin/sub-admins/${userId}`, { method: 'DELETE' }),

  // ── Blog Posts ──────────────────────────────────────────────────────────────
  listBlogPosts:  (page = 1, limit = 20) => adminFetch<BlogListResult>(`/blog/admin/all?page=${page}&limit=${limit}`),
  getBlogPost:    (id: string) => adminFetch<BlogPostAdmin>(`/blog/admin/${id}`),
  createBlogPost: (data: Partial<BlogPostAdmin>) => adminFetch<BlogPostAdmin>('/blog/admin', { method: 'POST', body: JSON.stringify(data) }),
  updateBlogPost: (id: string, data: Partial<BlogPostAdmin>) => adminFetch<BlogPostAdmin>(`/blog/admin/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteBlogPost: (id: string) => adminFetch(`/blog/admin/${id}`, { method: 'DELETE' }),

  // ── Winner Stories ─────────────────────────────────────────────────────────
  listWinnerStories:  () => adminFetch<WinnerStory[]>('/admin/winner-stories'),
  createWinnerStory:  (data: Partial<WinnerStory>) => adminFetch<WinnerStory>('/admin/winner-stories', { method: 'POST', body: JSON.stringify(data) }),
  updateWinnerStory:  (id: string, data: Partial<WinnerStory>) => adminFetch<WinnerStory>(`/admin/winner-stories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteWinnerStory:  (id: string) => adminFetch(`/admin/winner-stories/${id}`, { method: 'DELETE' }),
  publishWinnerStory: (data: Partial<WinnerStory>) => adminFetch<WinnerStory>('/admin/winner-stories', { method: 'POST', body: JSON.stringify({ ...data, isPublished: true }) }),

  // ── Analytics ───────────────────────────────────────────────────────────────
  getAnalyticsSummary: (days = 30) =>
    adminFetch<AnalyticsSummary>(`/analytics/summary?days=${days}`),

  // ── Visitor Intelligence ────────────────────────────────────────────────────
  getVisitorFunnel:      (days = 30) => adminFetch<VisitorFunnel>(`/tracking/funnel?days=${days}`),
  getAbandonedCheckouts: (days = 30) => adminFetch<AbandonedCheckout[]>(`/tracking/abandoned?days=${days}`),
  getVisitorSessions:    (days = 30) => adminFetch<VisitorSession[]>(`/tracking/sessions?days=${days}`),

  // ── Short Links ────────────────────────────────────────────────────────────
  listShortLinks:   () => adminFetch<ShortLink[]>('/admin/short-links'),
  createShortLink:  (data: { slug: string; destination: string; title?: string }) => adminFetch<ShortLink>('/admin/short-links', { method: 'POST', body: JSON.stringify(data) }),
  updateShortLink:  (id: string, data: Partial<ShortLink>) => adminFetch<ShortLink>(`/admin/short-links/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteShortLink:  (id: string) => adminFetch(`/admin/short-links/${id}`, { method: 'DELETE' }),

  // ── Events ─────────────────────────────────────────────────────────────────
  listAdminEvents:  () => adminFetch<SiteEvent[]>('/admin/events'),
  createEvent:      (data: Partial<SiteEvent>) => adminFetch<SiteEvent>('/admin/events', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent:      (id: string, data: Partial<SiteEvent>) => adminFetch<SiteEvent>(`/admin/events/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteEvent:      (id: string) => adminFetch(`/admin/events/${id}`, { method: 'DELETE' }),

  // ── Arena admin ────────────────────────────────────────────────────────────

  deleteDrawEvent: (id: string) =>
    adminFetch(`/admin/arena/events/${id}`, { method: 'DELETE' }),

  listDrawEvents: () =>
    adminFetch<AdminDrawEvent[]>('/admin/arena/events'),

  createDrawEvent: (data: { raffleId: string; title: string; description?: string; scheduledAt: string; youtubeVideoId?: string }) =>
    adminFetch<AdminDrawEvent>('/admin/arena/events', { method: 'POST', body: JSON.stringify(data) }),

  updateDrawEvent: (id: string, data: Partial<AdminDrawEvent>) =>
    adminFetch<AdminDrawEvent>(`/admin/arena/events/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  takeSnapshot: (drawEventId: string) =>
    adminFetch<AdminDrawSnapshot>(`/admin/arena/events/${drawEventId}/snapshot`, { method: 'POST' }),

  addWitness: (drawEventId: string, data: { witnessName: string; witnessRole: string; notes?: string }) =>
    adminFetch<AdminWitness>(`/admin/arena/events/${drawEventId}/witnesses`, { method: 'POST', body: JSON.stringify(data) }),

  approveWitness: (witnessId: string) =>
    adminFetch<AdminWitness>(`/admin/arena/witnesses/${witnessId}/approve`, { method: 'PATCH' }),

  recordMechanic: (drawEventId: string, data: { legalAuthRef: string; mechanicDesc: string }) =>
    adminFetch<AdminDrawMechanic>(`/admin/arena/events/${drawEventId}/mechanic`, { method: 'POST', body: JSON.stringify(data) }),

  executeDraw: (drawEventId: string) =>
    adminFetch(`/admin/arena/events/${drawEventId}/execute`, { method: 'POST' }),

  publishResult: (drawId: string) =>
    adminFetch(`/admin/arena/draws/${drawId}/publish`, { method: 'POST' }),

  verifyWinner: (drawId: string) =>
    adminFetch(`/admin/arena/draws/${drawId}/verify-winner`, { method: 'POST' }),

  listClaims: (status?: string) =>
    adminFetch<AdminWinnerClaim[]>(`/admin/arena/claims${status ? `?status=${status}` : ''}`),

  reviewClaim: (claimId: string, status: 'APPROVED' | 'REJECTED', reviewNote: string) =>
    adminFetch(`/admin/arena/claims/${claimId}/review`, { method: 'PATCH', body: JSON.stringify({ status, reviewNote }) }),

  seedSandbox: () =>
    adminFetch<{ message: string; raffleId: string; drawEventId: string; ticketCount: number; prizes: number }>('/admin/arena/sandbox/seed', { method: 'POST' }),

  startLiveDraw: (drawEventId: string) =>
    adminFetch<{ drawEventId: string; status: string; ticketCount: number; prizes: Array<{ label: string }> }>(`/admin/arena/events/${drawEventId}/live-draw/start`, { method: 'POST' }),

  startScramble: (drawEventId: string, durationSec: number) =>
    adminFetch<{ scrambleStartedAt: string; scrambleDurationSec: number }>(`/admin/arena/events/${drawEventId}/live-draw/scramble`, { method: 'POST', body: JSON.stringify({ durationSec }) }),

  pickPrize: (drawEventId: string, prizeIndex: number, idempotencyKey?: string) =>
    adminFetch<{ id: string; prizeIndex: number; prizeLabel: string; isRevealed: boolean }>(
      `/admin/arena/events/${drawEventId}/live-draw/pick/${prizeIndex}`,
      { method: 'POST', body: JSON.stringify({ idempotencyKey }) },
    ),

  revealPrize: (drawEventId: string, prizeIndex: number) =>
    adminFetch<LiveDrawPick>(`/admin/arena/events/${drawEventId}/live-draw/reveal/${prizeIndex}`, { method: 'POST' }),

  getDrawHistory: (drawEventId: string) =>
    adminFetch<DrawHistory>(`/admin/arena/events/${drawEventId}/history`),

  resetDraw: (drawEventId: string) =>
    adminFetch<{ message: string }>(`/admin/arena/events/${drawEventId}/live-draw/reset`, { method: 'POST' }),
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminStats {
  users: number; raffles: number; orders: number; revenueCents: number;
  openFraudFlags: number;
  ordersByStatus: Record<string, number>;
  rafflesByStatus: Record<string, number>;
}

export interface AdminUser {
  id: string; email: string; name: string; role: 'USER' | 'SUB_ADMIN' | 'ADMIN';
  phone: string | null; isEmailVerified: boolean;
  referralCode: string; rewardPoints: number;
  createdAt: string; updatedAt: string;
}

export interface IpLocation {
  country: string; region: string; city: string;
  lat: number; lon: number; isp: string;
}

export interface AdminUserDetail extends AdminUser {
  lastIp: string | null;
  lastSeenAt: string | null;
  totalSpentCents: number;
  totalTickets: number;
  orderStats: Record<string, { count: number; totalCents: number }>;
  orders: Array<{
    id: string; status: string; amountCents: number; slotNumber: number;
    createdAt: string; paidAt: string | null;
    raffle?: { id: string; title: string; prizeDescription: string };
  }>;
  tickets: Array<{
    id: string; ticketNumber: number; status: string;
    purchasedAt: string | null; createdAt: string;
    raffle?: { id: string; title: string; status: string; drawDate: string; prizeDescription: string };
  }>;
  slotReservations: Array<{
    slotNumber: number; state: string; createdAt: string; expiresAt: string;
    raffle?: { id: string; title: string };
  }>;
  rewards: Array<{ id: string; type: string; points: number; description: string; createdAt: string }>;
  fraudFlags: Array<{ id: string; reason: string; status: string; createdAt: string }>;
  referralsMade: Array<{ id: string; createdAt: string; referred: { id: string; name: string; email: string } }>;
}

export interface AdminOrder {
  id: string; userId: string; raffleId: string; slotNumber: number;
  amountCents: number; feeCents: number; currency: string; status: string;
  idempotencyKey: string; providerOrderId: string | null;
  paidAt: string | null; cancelledAt: string | null; createdAt: string; updatedAt: string;
  user?: { id: string; name: string; email: string; phone: string | null; lastIp: string | null; lastCity: string | null; lastCountry: string | null };
  raffle?: { id: string; title: string };
  paymentAttempts?: Array<{ id: string; providerRef: string | null; status: string; amountCents: number; createdAt: string }>;
  refunds?: Array<{ id: string; amountCents: number; reason: string; status: string; createdAt: string }>;
}

export interface AdminRaffle {
  id: string; title: string; description: string; prizeDescription: string;
  ticketPrice: number; maxTickets: number; soldTickets: number;
  drawDate: string; status: string; createdAt: string;
}

export interface AdminVehicle {
  id: string; make: string; model: string; year: number; trim: string;
  condition: string; priceCents: number; description: string;
  imageUrls: string[]; features: string[]; isActive: boolean;
  raffleId: string | null; createdAt: string;
}

export interface AdminCampaign {
  id: string; title: string; subtitle: string; description: string;
  imageUrl: string; ctaLabel: string; ctaHref: string;
  status: string; endsAt: string | null; badge: string | null; createdAt: string;
}

export interface FraudFlag {
  id: string; userId: string; orderId: string | null;
  reason: string; status: string; reviewNote: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string };
}

export interface AuditEntry {
  id: string; adminId: string; action: string;
  targetType: string; targetId: string;
  before: unknown; after: unknown; ipAddress: string | null; createdAt: string;
  admin?: { id: string; name: string; email: string };
}

export interface RewardEntry {
  id: string; type: string; points: number; description: string; createdAt: string;
}

export interface ReferralLinkAdmin {
  id: string; userId: string; slug: string; clicks: number; conversions: number;
  url: string; createdAt: string;
  user?: { id: string; name: string; email: string };
}

export interface SiteEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  isFeatured: boolean;
  imageUrl: string;
  location: string;
  address: string;
  date: string;
  time: string;
  registrationUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDrawEvent {
  id: string; raffleId: string; title: string; description: string;
  youtubeVideoId: string | null; scheduledAt: string; status: string;
  liveStartedAt: string | null; completedAt: string | null;
  scrambleStartedAt: string | null;
  scrambleDurationSec: number | null;
  mechanic?: AdminDrawMechanic | null;
  witnesses?: AdminWitness[];
  snapshots?: AdminDrawSnapshot[];
  _count?: { snapshots: number };
  raffle?: { id: string; title: string; status: string; soldTickets: number; maxTickets: number; prizes?: Array<{ label: string }> };
  liveDrawPicks?: Array<{ prizeIndex: number; isRevealed: boolean; ticketNumber?: number | null; winnerName?: string | null; winnerId?: string | null; revealedAt?: string | null }>;
  createdAt: string;
}

export interface AdminDrawSnapshot {
  id: string; drawEventId: string; raffleId: string;
  ticketCount: number; participantCount: number;
  ticketPoolHash: string; takenById: string; createdAt: string;
}

export interface AdminWitness {
  id: string; drawEventId: string; witnessName: string; witnessRole: string;
  signatureHash: string; status: string; approvedAt: string | null;
  notes: string | null; createdAt: string;
}

export interface AdminDrawMechanic {
  id: string; drawEventId: string; legalAuthRef: string;
  mechanicDesc: string; approvedById: string; approvedAt: string;
}

export interface AdminWinnerClaim {
  id: string; drawId: string; userId: string; fullName: string;
  contactEmail: string; contactPhone: string; idDocRef: string;
  notes: string | null; status: string;
  reviewedBy: string | null; reviewedAt: string | null; reviewNote: string | null;
  createdAt: string;
  draw?: { raffle?: { id: string; title: string } };
}

export interface LiveDrawPick {
  id: string;
  drawEventId: string;
  prizeIndex: number;
  prizeLabel: string;
  winningTicketId: string | null;
  winnerId: string | null;
  ticketNumber: number | null;
  winnerName: string | null;
  isRevealed: boolean;
  pickedAt: string;
  revealedAt: string | null;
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

export interface LiveDrawState {
  drawEventId: string;
  status: string;
  raffleTitle: string;
  prizes: Array<{ label: string }>;
  raffle?: { soldTickets: number; maxTickets: number };
  ticketNumbers?: number[];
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
    wheelPhase: 'spinning' | 'stopped' | 'revealed';
  }>;
}

export interface DiscountRule {
  id: string;
  raffleId: string | null;
  minTickets: number;
  discountType: 'FIXED' | 'PERCENT';
  discountValue: number;
  label: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  raffle?: { id: string; title: string } | null;
}

export interface ShortLink {
  id: string;
  slug: string;
  destination: string;
  title: string;
  clicks: number;
  isActive: boolean;
  createdById: string;
  createdBy?: { id: string; name: string; email: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface SubAdminRecord {
  id: string;
  userId: string;
  permissions: string[];
  grantedById: string;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email: string; role: string };
}

export interface BlogPostAdmin {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl: string;
  status: 'DRAFT' | 'PUBLISHED';
  authorId: string;
  author: { id: string; name: string; avatarUrl?: string | null };
  metaTitle: string;
  metaDesc: string;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogListResult {
  posts: BlogPostAdmin[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyticsSummary {
  total: number;
  days: number;
  byCountry: Array<{ country: string; count: number }>;
  byPage:    Array<{ path: string; count: number }>;
  byDevice:  Array<{ device: string; count: number }>;
  byDay:     Array<{ day: string; count: number }>;
}

export interface WinnerStory {
  id: string;
  winnerName: string;
  carName: string;
  imageUrl: string;
  quote: string;
  raffleTitle: string;
  drawnAt: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitorFunnel {
  days: number;
  sessions: number;
  raffleViews: number;
  slotChecks: number;
  checkoutStarts: number;
  checkoutAbandoned: number;
  purchases: number;
  leads: number;
  leadsAbandoned: number;
  leadsConverted: number;
  topRaffles: Array<{ raffleId: string | null; raffleTitle: string | null; views: number }>;
  recentLeads: Array<{
    id: string; name: string; email: string; phone: string;
    raffleId: string | null; raffleTitle: string | null;
    slotNumbers: number[]; consentGiven: boolean; source: string;
    convertedAt: string | null; createdAt: string;
    session: { country: string; device: string; utmSource: string } | null;
  }>;
}

export interface AbandonedCheckout {
  sessionId: string;
  raffleId: string | null;
  raffleTitle: string | null;
  slotNumbers: number[];
  abandonedAt: string;
  country: string;
  device: string;
  lead: { name: string; email: string; phone: string } | null;
}

export interface VisitorSession {
  sessionId: string;
  userId: string | null;
  country: string;
  city: string;
  device: string;
  referrer: string;
  utmSource: string;
  firstSeenAt: string;
  lastSeenAt: string;
  eventCount: number;
  visitedHome: boolean;
  viewedRaffle: boolean;
  checkedSlots: boolean;
  selectedSlot: boolean;
  startedCheckout: boolean;
  abandoned: boolean;
  purchased: boolean;
  capturedLead: boolean;
  lastRaffleId: string | null;
  lastRaffleTitle: string | null;
  allSlots: number[];
  events: Array<{
    type: string;
    raffleTitle: string | null;
    slotNumbers: number[];
    metadata: unknown;
    at: string;
  }>;
  lead: {
    name: string;
    email: string;
    phone: string;
    source: string;
    convertedAt: string | null;
  } | null;
}
