import type { Order, PaymentAttempt, Refund } from '@bys/types';

// ─── Pure helpers (mirror service/UI logic) ───────────────────────────────────

function formatAmount(amountCents: number, currency: string): string {
  return `${currency} $${(amountCents / 100).toFixed(2)}`;
}

function isRefundEligible(order: Pick<Order, 'status'>): boolean {
  return order.status === 'PAID';
}

function isTerminalStatus(status: Order['status']): boolean {
  return status === 'PAID' || status === 'REFUNDED' || status === 'FAILED' || status === 'CANCELLED';
}

function buildIdempotencyKey(raffleId: string, slotNumber: number, userId: string): string {
  return `${raffleId}-${slotNumber}-${userId}`;
}

function latestPaymentAttempt(attempts: PaymentAttempt[]): PaymentAttempt | null {
  if (!attempts.length) return null;
  return [...attempts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
}

function orderStatusVariant(status: Order['status']): string {
  const map: Record<Order['status'], string> = {
    PAID:      'success',
    PENDING:   'warning',
    FAILED:    'error',
    REFUNDED:  'info',
    CANCELLED: 'default',
  };
  return map[status];
}

function reconcileStaleOrder(createdAt: string, thresholdMs = 10 * 60 * 1000): boolean {
  return Date.now() - new Date(createdAt).getTime() > thresholdMs;
}

function totalRefunded(refunds: Refund[]): number {
  return refunds
    .filter((r) => r.status === 'SUCCEEDED')
    .reduce((sum, r) => sum + r.amountCents, 0);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Order amount formatting', () => {
  it('formats 5000 cents as SGD $50.00', () => {
    expect(formatAmount(5000, 'SGD')).toBe('SGD $50.00');
  });

  it('formats 100 cents as SGD $1.00', () => {
    expect(formatAmount(100, 'SGD')).toBe('SGD $1.00');
  });

  it('formats 0 cents as SGD $0.00', () => {
    expect(formatAmount(0, 'SGD')).toBe('SGD $0.00');
  });

  it('formats 9999 cents as SGD $99.99', () => {
    expect(formatAmount(9999, 'SGD')).toBe('SGD $99.99');
  });
});

describe('Refund eligibility', () => {
  it('PAID order is refund eligible', () => {
    expect(isRefundEligible({ status: 'PAID' })).toBe(true);
  });

  it('PENDING order is not refund eligible', () => {
    expect(isRefundEligible({ status: 'PENDING' })).toBe(false);
  });

  it('FAILED order is not refund eligible', () => {
    expect(isRefundEligible({ status: 'FAILED' })).toBe(false);
  });

  it('REFUNDED order is not refund eligible again', () => {
    expect(isRefundEligible({ status: 'REFUNDED' })).toBe(false);
  });

  it('CANCELLED order is not refund eligible', () => {
    expect(isRefundEligible({ status: 'CANCELLED' })).toBe(false);
  });
});

describe('Terminal status detection', () => {
  it('PAID is terminal', () => expect(isTerminalStatus('PAID')).toBe(true));
  it('REFUNDED is terminal', () => expect(isTerminalStatus('REFUNDED')).toBe(true));
  it('FAILED is terminal', () => expect(isTerminalStatus('FAILED')).toBe(true));
  it('CANCELLED is terminal', () => expect(isTerminalStatus('CANCELLED')).toBe(true));
  it('PENDING is not terminal', () => expect(isTerminalStatus('PENDING')).toBe(false));
});

describe('Idempotency key generation', () => {
  it('produces stable key for same inputs', () => {
    const k1 = buildIdempotencyKey('raffle-1', 5, 'user-a');
    const k2 = buildIdempotencyKey('raffle-1', 5, 'user-a');
    expect(k1).toBe(k2);
  });

  it('produces different keys for different slots', () => {
    const k1 = buildIdempotencyKey('raffle-1', 5, 'user-a');
    const k2 = buildIdempotencyKey('raffle-1', 6, 'user-a');
    expect(k1).not.toBe(k2);
  });

  it('produces different keys for different raffles', () => {
    const k1 = buildIdempotencyKey('raffle-1', 5, 'user-a');
    const k2 = buildIdempotencyKey('raffle-2', 5, 'user-a');
    expect(k1).not.toBe(k2);
  });

  it('produces different keys for different users', () => {
    const k1 = buildIdempotencyKey('raffle-1', 5, 'user-a');
    const k2 = buildIdempotencyKey('raffle-1', 5, 'user-b');
    expect(k1).not.toBe(k2);
  });
});

describe('Latest payment attempt', () => {
  const makeAttempt = (id: string, createdAt: string, status: PaymentAttempt['status']): PaymentAttempt => ({
    id, orderId: 'o1', providerRef: null, status, amountCents: 5000,
    failureReason: null, createdAt,
  });

  it('returns null for empty attempts', () => {
    expect(latestPaymentAttempt([])).toBeNull();
  });

  it('returns the single attempt when only one exists', () => {
    const a = makeAttempt('pa-1', '2024-01-01T00:00:00Z', 'SUCCEEDED');
    expect(latestPaymentAttempt([a])).toEqual(a);
  });

  it('returns the most recent attempt', () => {
    const a1 = makeAttempt('pa-1', '2024-01-01T00:00:00Z', 'FAILED');
    const a2 = makeAttempt('pa-2', '2024-01-02T00:00:00Z', 'SUCCEEDED');
    expect(latestPaymentAttempt([a1, a2])?.id).toBe('pa-2');
  });
});

describe('Order status badge variant', () => {
  it('PAID maps to success', () => expect(orderStatusVariant('PAID')).toBe('success'));
  it('PENDING maps to warning', () => expect(orderStatusVariant('PENDING')).toBe('warning'));
  it('FAILED maps to error', () => expect(orderStatusVariant('FAILED')).toBe('error'));
  it('REFUNDED maps to info', () => expect(orderStatusVariant('REFUNDED')).toBe('info'));
  it('CANCELLED maps to default', () => expect(orderStatusVariant('CANCELLED')).toBe('default'));
});

describe('Reconciliation — stale order detection', () => {
  it('marks order stale when older than threshold', () => {
    const old = new Date(Date.now() - 11 * 60 * 1000).toISOString();
    expect(reconcileStaleOrder(old)).toBe(true);
  });

  it('does not mark order stale when within threshold', () => {
    const recent = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(reconcileStaleOrder(recent)).toBe(false);
  });

  it('boundary: exactly at threshold is not stale', () => {
    const boundary = new Date(Date.now() - 10 * 60 * 1000 + 500).toISOString();
    expect(reconcileStaleOrder(boundary)).toBe(false);
  });
});

describe('Total refunded calculation', () => {
  const makeRefund = (id: string, amountCents: number, status: Refund['status']): Refund => ({
    id, orderId: 'o1', amountCents, reason: 'test', status,
    providerRef: null, processedAt: null, createdAt: new Date().toISOString(),
  });

  it('returns 0 when no refunds', () => {
    expect(totalRefunded([])).toBe(0);
  });

  it('sums only SUCCEEDED refunds', () => {
    const refunds = [
      makeRefund('r1', 5000, 'SUCCEEDED'),
      makeRefund('r2', 5000, 'FAILED'),
      makeRefund('r3', 2500, 'SUCCEEDED'),
    ];
    expect(totalRefunded(refunds)).toBe(7500);
  });

  it('returns 0 when all refunds failed', () => {
    const refunds = [makeRefund('r1', 5000, 'FAILED')];
    expect(totalRefunded(refunds)).toBe(0);
  });
});
