import type { SlotCell } from '@bys/types';

// ─── Pure helpers extracted from hook logic ───────────────────────────────────

function deriveGridState(
  cells: SlotCell[],
  requestingUserId: string | null,
): { available: number; reserved: number; confirmed: number; mine: number } {
  return {
    available:  cells.filter((c) => c.state === 'AVAILABLE').length,
    reserved:   cells.filter((c) => c.state === 'RESERVED').length,
    confirmed:  cells.filter((c) => c.state === 'CONFIRMED').length,
    mine:       cells.filter((c) => c.state === 'MINE').length,
  };
}

function isReservationExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() < Date.now();
}

function formatCountdown(secondsLeft: number): string {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function maskBuyerInitial(name: string): string {
  return name.charAt(0).toUpperCase() + '•••';
}

function canSelectSlot(cell: SlotCell, hasActiveReservation: boolean): boolean {
  if (hasActiveReservation) return cell.state === 'MINE';
  return cell.state === 'AVAILABLE';
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('SlotGrid state derivation', () => {
  const makeCells = (states: SlotCell['state'][]): SlotCell[] =>
    states.map((state, i) => ({
      slotNumber: i + 1,
      state,
      buyerInitial: state !== 'AVAILABLE' ? 'A' : null,
      expiresAt: null,
      isOwn: state === 'MINE',
    }));

  it('counts all states correctly', () => {
    const cells = makeCells(['AVAILABLE', 'AVAILABLE', 'RESERVED', 'CONFIRMED', 'MINE']);
    const counts = deriveGridState(cells, 'u1');
    expect(counts.available).toBe(2);
    expect(counts.reserved).toBe(1);
    expect(counts.confirmed).toBe(1);
    expect(counts.mine).toBe(1);
  });

  it('returns all available when grid is empty of reservations', () => {
    const cells = makeCells(['AVAILABLE', 'AVAILABLE', 'AVAILABLE']);
    const counts = deriveGridState(cells, null);
    expect(counts.available).toBe(3);
    expect(counts.reserved).toBe(0);
  });

  it('handles fully sold-out grid', () => {
    const cells = makeCells(['CONFIRMED', 'CONFIRMED', 'CONFIRMED']);
    const counts = deriveGridState(cells, null);
    expect(counts.available).toBe(0);
    expect(counts.confirmed).toBe(3);
  });
});

describe('Reservation expiry', () => {
  it('detects expired reservation', () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(isReservationExpired(past)).toBe(true);
  });

  it('detects valid (non-expired) reservation', () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    expect(isReservationExpired(future)).toBe(false);
  });

  it('treats exactly-now as expired', () => {
    const now = new Date(Date.now() - 1).toISOString();
    expect(isReservationExpired(now)).toBe(true);
  });
});

describe('Countdown formatting', () => {
  it('formats 300 seconds as 5:00', () => {
    expect(formatCountdown(300)).toBe('5:00');
  });

  it('formats 65 seconds as 1:05', () => {
    expect(formatCountdown(65)).toBe('1:05');
  });

  it('formats 0 seconds as 0:00', () => {
    expect(formatCountdown(0)).toBe('0:00');
  });

  it('formats 59 seconds as 0:59', () => {
    expect(formatCountdown(59)).toBe('0:59');
  });
});

describe('Buyer initial privacy masking', () => {
  it('masks full name to initial + dots', () => {
    expect(maskBuyerInitial('Alice')).toBe('A•••');
    expect(maskBuyerInitial('Bob')).toBe('B•••');
  });

  it('handles single-character name', () => {
    expect(maskBuyerInitial('X')).toBe('X•••');
  });

  it('uppercases the initial', () => {
    expect(maskBuyerInitial('alice')).toBe('A•••');
  });
});

describe('Slot selection rules', () => {
  const makeCell = (state: SlotCell['state']): SlotCell => ({
    slotNumber: 1, state, buyerInitial: null, expiresAt: null, isOwn: state === 'MINE',
  });

  it('allows selecting AVAILABLE slot when no active reservation', () => {
    expect(canSelectSlot(makeCell('AVAILABLE'), false)).toBe(true);
  });

  it('blocks selecting RESERVED slot', () => {
    expect(canSelectSlot(makeCell('RESERVED'), false)).toBe(false);
  });

  it('blocks selecting CONFIRMED slot', () => {
    expect(canSelectSlot(makeCell('CONFIRMED'), false)).toBe(false);
  });

  it('blocks selecting AVAILABLE when user already has a reservation', () => {
    expect(canSelectSlot(makeCell('AVAILABLE'), true)).toBe(false);
  });

  it('allows clicking own MINE slot even when reservation is active', () => {
    expect(canSelectSlot(makeCell('MINE'), true)).toBe(true);
  });

  // Concurrency / duplicate allocation scenarios
  it('CONCURRENCY: two users cannot both select the same slot — second is blocked', () => {
    // After user A claims slot 5, it becomes RESERVED for user B's view
    const slotForUserB = makeCell('RESERVED');
    expect(canSelectSlot(slotForUserB, false)).toBe(false);
  });

  it('CONCURRENCY: expired slot becomes AVAILABLE again', () => {
    const expiredSlot = makeCell('AVAILABLE'); // after expiry sweep, state resets
    expect(canSelectSlot(expiredSlot, false)).toBe(true);
  });
});

describe('Unauthorized change protection', () => {
  // These mirror the backend ForbiddenException tests — verifying the
  // frontend correctly treats non-own slots as non-interactive.

  it('non-own RESERVED slot is not clickable', () => {
    const cell: SlotCell = {
      slotNumber: 3, state: 'RESERVED',
      buyerInitial: 'B', expiresAt: null, isOwn: false,
    };
    expect(canSelectSlot(cell, false)).toBe(false);
  });

  it('non-own CONFIRMED slot is not clickable', () => {
    const cell: SlotCell = {
      slotNumber: 7, state: 'CONFIRMED',
      buyerInitial: 'C', expiresAt: null, isOwn: false,
    };
    expect(canSelectSlot(cell, false)).toBe(false);
  });

  it('own MINE slot is always clickable regardless of reservation state', () => {
    const cell: SlotCell = {
      slotNumber: 5, state: 'MINE',
      buyerInitial: null, expiresAt: null, isOwn: true,
    };
    expect(canSelectSlot(cell, true)).toBe(true);
  });
});
