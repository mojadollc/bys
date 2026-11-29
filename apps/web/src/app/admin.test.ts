// ─── Pure helpers mirroring admin service / UI logic ─────────────────────────

type UserRole = 'USER' | 'ADMIN';
type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
type FraudFlagStatus = 'OPEN' | 'REVIEWED' | 'DISMISSED';

function isAdmin(role: UserRole): boolean {
  return role === 'ADMIN';
}

function canAccessAdminRoute(role: UserRole): boolean {
  return role === 'ADMIN';
}

function canRefundOrder(status: OrderStatus): boolean {
  return status === 'PAID';
}

function canResolveFraudFlag(status: FraudFlagStatus): boolean {
  return status === 'OPEN';
}

function rewardLedgerBalance(entries: Array<{ points: number }>): number {
  return entries.reduce((sum, e) => sum + e.points, 0);
}

function formatRevenue(cents: number): string {
  return `SGD $${(cents / 100).toFixed(2)}`;
}

function auditActionLabel(action: string): string {
  const map: Record<string, string> = {
    USER_ROLE_CHANGED:    'Role Changed',
    USER_BANNED:          'User Banned',
    ORDER_REFUNDED:       'Order Refunded',
    REWARD_CREDITED:      'Reward Credited',
    REWARD_DEBITED:       'Reward Debited',
    VEHICLE_CREATED:      'Vehicle Created',
    VEHICLE_UPDATED:      'Vehicle Updated',
    VEHICLE_DELETED:      'Vehicle Deleted',
    CAMPAIGN_CREATED:     'Campaign Created',
    CAMPAIGN_UPDATED:     'Campaign Updated',
    CAMPAIGN_DELETED:     'Campaign Deleted',
    FRAUD_FLAG_CREATED:   'Fraud Flag Created',
    FRAUD_FLAG_RESOLVED:  'Fraud Flag Resolved',
  };
  return map[action] ?? action;
}

function velocityExceedsThreshold(orderCount: number, threshold = 3): boolean {
  return orderCount > threshold;
}

function campaignStatusNext(current: string): string {
  const cycle: Record<string, string> = { DRAFT: 'ACTIVE', ACTIVE: 'ENDED', ENDED: 'DRAFT' };
  return cycle[current] ?? 'DRAFT';
}

function slugIsValid(slug: string): boolean {
  return /^[a-f0-9]{10}$/.test(slug);
}

function purchaseRewardEnabled(): boolean {
  // Must remain false unless ENABLE_PURCHASE_REWARDS=true is explicitly set
  return process.env.ENABLE_PURCHASE_REWARDS === 'true';
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('RBAC guards', () => {
  it('ADMIN role passes admin check', () => expect(isAdmin('ADMIN')).toBe(true));
  it('USER role fails admin check', () => expect(isAdmin('USER')).toBe(false));
  it('ADMIN can access admin routes', () => expect(canAccessAdminRoute('ADMIN')).toBe(true));
  it('USER cannot access admin routes', () => expect(canAccessAdminRoute('USER')).toBe(false));
});

describe('Order refund eligibility (admin)', () => {
  it('PAID order can be refunded', () => expect(canRefundOrder('PAID')).toBe(true));
  it('PENDING order cannot be refunded', () => expect(canRefundOrder('PENDING')).toBe(false));
  it('FAILED order cannot be refunded', () => expect(canRefundOrder('FAILED')).toBe(false));
  it('REFUNDED order cannot be refunded again', () => expect(canRefundOrder('REFUNDED')).toBe(false));
});

describe('Fraud flag resolution', () => {
  it('OPEN flag can be resolved', () => expect(canResolveFraudFlag('OPEN')).toBe(true));
  it('REVIEWED flag cannot be re-resolved', () => expect(canResolveFraudFlag('REVIEWED')).toBe(false));
  it('DISMISSED flag cannot be re-resolved', () => expect(canResolveFraudFlag('DISMISSED')).toBe(false));
});

describe('Fraud velocity threshold', () => {
  it('flags when count exceeds threshold', () => expect(velocityExceedsThreshold(4)).toBe(true));
  it('does not flag at exactly threshold', () => expect(velocityExceedsThreshold(3)).toBe(false));
  it('does not flag below threshold', () => expect(velocityExceedsThreshold(1)).toBe(false));
});

describe('Reward ledger balance', () => {
  it('sums positive and negative entries', () => {
    const entries = [{ points: 100 }, { points: 50 }, { points: -30 }];
    expect(rewardLedgerBalance(entries)).toBe(120);
  });

  it('returns 0 for empty ledger', () => {
    expect(rewardLedgerBalance([])).toBe(0);
  });

  it('handles admin debit (negative points)', () => {
    const entries = [{ points: 200 }, { points: -200 }];
    expect(rewardLedgerBalance(entries)).toBe(0);
  });
});

describe('Revenue formatting', () => {
  it('formats 250000 cents as SGD $2500.00', () => expect(formatRevenue(250000)).toBe('SGD $2500.00'));
  it('formats 0 as SGD $0.00', () => expect(formatRevenue(0)).toBe('SGD $0.00'));
});

describe('Audit action labels', () => {
  it('maps USER_ROLE_CHANGED correctly', () => expect(auditActionLabel('USER_ROLE_CHANGED')).toBe('Role Changed'));
  it('maps ORDER_REFUNDED correctly', () => expect(auditActionLabel('ORDER_REFUNDED')).toBe('Order Refunded'));
  it('returns raw action for unknown', () => expect(auditActionLabel('UNKNOWN_ACTION')).toBe('UNKNOWN_ACTION'));
});

describe('Campaign status cycle', () => {
  it('DRAFT → ACTIVE', () => expect(campaignStatusNext('DRAFT')).toBe('ACTIVE'));
  it('ACTIVE → ENDED', () => expect(campaignStatusNext('ACTIVE')).toBe('ENDED'));
  it('ENDED → DRAFT', () => expect(campaignStatusNext('ENDED')).toBe('DRAFT'));
});

describe('Referral link slug validation', () => {
  it('accepts valid 10-char hex slug', () => expect(slugIsValid('a1b2c3d4e5')).toBe(true));
  it('rejects slug that is too short', () => expect(slugIsValid('abc')).toBe(false));
  it('rejects slug with non-hex chars', () => expect(slugIsValid('zzzzzzzzzz')).toBe(false));
});

describe('Purchase reward feature flag', () => {
  it('is disabled by default (no env var set)', () => {
    expect(purchaseRewardEnabled()).toBe(false);
  });
});
