/**
 * Phase 7 — Arena pure-logic tests (no DOM, no network)
 * Tests: draw gate logic, snapshot hash verification, witness signature,
 *        result publication guard, claim eligibility, event calendar grouping,
 *        audit action labels, status badge mapping.
 */

import { createHash } from 'crypto';

// ─── Helpers (mirrors arena.service.ts logic) ─────────────────────────────────

function computeTicketPoolHash(ticketIds: string[]): string {
  return createHash('sha256').update([...ticketIds].sort().join(',')).digest('hex');
}

function computeWitnessSignature(witnessName: string, drawEventId: string, isoTimestamp: string): string {
  return createHash('sha256').update(`${witnessName}:${drawEventId}:${isoTimestamp}`).digest('hex');
}

type DrawGateState = {
  hasMechanic: boolean;
  hasApprovedWitness: boolean;
  hasSnapshot: boolean;
  raffleStatus: string;
  paidTicketCount: number;
  eventStatus: string;
};

function checkDrawGates(state: DrawGateState): { allowed: boolean; reason?: string } {
  if (state.eventStatus === 'COMPLETED') return { allowed: false, reason: 'Draw already executed' };
  if (state.eventStatus === 'CANCELLED') return { allowed: false, reason: 'Draw event is cancelled' };
  if (!state.hasMechanic) return { allowed: false, reason: 'No legal authorization recorded' };
  if (!state.hasApprovedWitness) return { allowed: false, reason: 'No approved witness' };
  if (!state.hasSnapshot) return { allowed: false, reason: 'No ticket pool snapshot taken' };
  if (state.raffleStatus !== 'ACTIVE') return { allowed: false, reason: 'Raffle must be ACTIVE' };
  if (state.paidTicketCount === 0) return { allowed: false, reason: 'No paid tickets' };
  return { allowed: true };
}

function canPublishResult(resultPublishedAt: string | null): { allowed: boolean; reason?: string } {
  if (resultPublishedAt) return { allowed: false, reason: 'Result already published' };
  return { allowed: true };
}

function canViewPublicResult(resultPublishedAt: string | null): { allowed: boolean; reason?: string } {
  if (!resultPublishedAt) return { allowed: false, reason: 'Result not yet published' };
  return { allowed: true };
}

function canSubmitClaim(
  winnerId: string,
  requestingUserId: string,
  resultPublishedAt: string | null,
  existingClaim: boolean,
): { allowed: boolean; reason?: string } {
  if (winnerId !== requestingUserId) return { allowed: false, reason: 'Only the winner can submit a claim' };
  if (!resultPublishedAt) return { allowed: false, reason: 'Result not yet published' };
  if (existingClaim) return { allowed: false, reason: 'Claim already submitted' };
  return { allowed: true };
}

function groupEventsByMonth(events: Array<{ scheduledAt: string; title: string }>): Record<string, typeof events> {
  return events.reduce<Record<string, typeof events>>((acc, ev) => {
    const month = new Date(ev.scheduledAt).toLocaleString('default', { month: 'long', year: 'numeric' });
    (acc[month] ??= []).push(ev);
    return acc;
  }, {});
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  DRAW_EVENT_CREATED:    'Draw Event Created',
  DRAW_EVENT_UPDATED:    'Draw Event Updated',
  DRAW_AUTHORIZED:       'Draw Authorized',
  DRAW_SNAPSHOT_TAKEN:   'Snapshot Taken',
  DRAW_EXECUTED:         'Draw Executed',
  DRAW_RESULT_PUBLISHED: 'Result Published',
  DRAW_WINNER_VERIFIED:  'Winner Verified',
  DRAW_CLAIM_SUBMITTED:  'Claim Submitted',
};

const STATUS_BADGE_CLASS: Record<string, string> = {
  SCHEDULED: 'text-blue-400',
  LIVE:      'text-red-400',
  COMPLETED: 'text-emerald-400',
  CANCELLED: 'text-dark-400',
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Phase 7 — Arena Logic', () => {

  // ── Ticket pool hash ────────────────────────────────────────────────────────

  describe('computeTicketPoolHash', () => {
    it('produces a 64-char hex string', () => {
      expect(computeTicketPoolHash(['t1', 't2'])).toHaveLength(64);
    });

    it('is order-independent', () => {
      const h1 = computeTicketPoolHash(['t-c', 't-a', 't-b']);
      const h2 = computeTicketPoolHash(['t-a', 't-b', 't-c']);
      expect(h1).toBe(h2);
    });

    it('changes when ticket set changes', () => {
      expect(computeTicketPoolHash(['t-a', 't-b']))
        .not.toBe(computeTicketPoolHash(['t-a', 't-b', 't-c']));
    });

    it('is deterministic across calls', () => {
      const ids = ['uuid-1', 'uuid-2', 'uuid-3'];
      expect(computeTicketPoolHash(ids)).toBe(computeTicketPoolHash(ids));
    });

    it('handles single ticket', () => {
      expect(computeTicketPoolHash(['only-ticket'])).toHaveLength(64);
    });
  });

  // ── Witness signature ───────────────────────────────────────────────────────

  describe('computeWitnessSignature', () => {
    const ISO = '2025-12-01T10:00:00.000Z';

    it('produces a 64-char hex string', () => {
      expect(computeWitnessSignature('Jane Smith', 'ev1', ISO)).toHaveLength(64);
    });

    it('is deterministic', () => {
      const h1 = computeWitnessSignature('Jane Smith', 'ev1', ISO);
      const h2 = computeWitnessSignature('Jane Smith', 'ev1', ISO);
      expect(h1).toBe(h2);
    });

    it('differs for different witness names', () => {
      expect(computeWitnessSignature('Jane Smith', 'ev1', ISO))
        .not.toBe(computeWitnessSignature('John Doe', 'ev1', ISO));
    });

    it('differs for different event IDs', () => {
      expect(computeWitnessSignature('Jane Smith', 'ev1', ISO))
        .not.toBe(computeWitnessSignature('Jane Smith', 'ev2', ISO));
    });

    it('differs for different timestamps', () => {
      expect(computeWitnessSignature('Jane Smith', 'ev1', ISO))
        .not.toBe(computeWitnessSignature('Jane Smith', 'ev1', '2025-12-02T10:00:00.000Z'));
    });
  });

  // ── Draw gate checks ────────────────────────────────────────────────────────

  describe('checkDrawGates', () => {
    const PASS: DrawGateState = {
      hasMechanic: true, hasApprovedWitness: true, hasSnapshot: true,
      raffleStatus: 'ACTIVE', paidTicketCount: 50, eventStatus: 'SCHEDULED',
    };

    it('allows draw when all gates pass', () => {
      expect(checkDrawGates(PASS).allowed).toBe(true);
    });

    it('blocks when no mechanic', () => {
      const r = checkDrawGates({ ...PASS, hasMechanic: false });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/legal authorization/i);
    });

    it('blocks when no approved witness', () => {
      const r = checkDrawGates({ ...PASS, hasApprovedWitness: false });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/witness/i);
    });

    it('blocks when no snapshot', () => {
      const r = checkDrawGates({ ...PASS, hasSnapshot: false });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/snapshot/i);
    });

    it('blocks when raffle not ACTIVE', () => {
      const r = checkDrawGates({ ...PASS, raffleStatus: 'DRAFT' });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/ACTIVE/);
    });

    it('blocks when no paid tickets', () => {
      const r = checkDrawGates({ ...PASS, paidTicketCount: 0 });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/paid tickets/i);
    });

    it('blocks when event already COMPLETED', () => {
      const r = checkDrawGates({ ...PASS, eventStatus: 'COMPLETED' });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/already executed/i);
    });

    it('blocks when event CANCELLED', () => {
      const r = checkDrawGates({ ...PASS, eventStatus: 'CANCELLED' });
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/cancelled/i);
    });
  });

  // ── Result publication guard ────────────────────────────────────────────────

  describe('canPublishResult', () => {
    it('allows publication when not yet published', () => {
      expect(canPublishResult(null).allowed).toBe(true);
    });

    it('blocks if already published', () => {
      const r = canPublishResult('2025-12-01T12:00:00.000Z');
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/already published/i);
    });
  });

  describe('canViewPublicResult', () => {
    it('allows viewing when published', () => {
      expect(canViewPublicResult('2025-12-01T12:00:00.000Z').allowed).toBe(true);
    });

    it('blocks viewing when not yet published', () => {
      const r = canViewPublicResult(null);
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/not yet published/i);
    });
  });

  // ── Claim eligibility ───────────────────────────────────────────────────────

  describe('canSubmitClaim', () => {
    const PUBLISHED = '2025-12-01T12:00:00.000Z';

    it('allows winner to submit claim', () => {
      expect(canSubmitClaim('u1', 'u1', PUBLISHED, false).allowed).toBe(true);
    });

    it('blocks non-winner', () => {
      const r = canSubmitClaim('u1', 'u2', PUBLISHED, false);
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/winner/i);
    });

    it('blocks if result not published', () => {
      const r = canSubmitClaim('u1', 'u1', null, false);
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/not yet published/i);
    });

    it('blocks duplicate claim', () => {
      const r = canSubmitClaim('u1', 'u1', PUBLISHED, true);
      expect(r.allowed).toBe(false);
      expect(r.reason).toMatch(/already submitted/i);
    });
  });

  // ── Event calendar grouping ─────────────────────────────────────────────────

  describe('groupEventsByMonth', () => {
    it('groups events by month-year', () => {
      const events = [
        { scheduledAt: '2025-12-01T10:00:00Z', title: 'Dec Draw 1' },
        { scheduledAt: '2025-12-15T10:00:00Z', title: 'Dec Draw 2' },
        { scheduledAt: '2026-01-10T10:00:00Z', title: 'Jan Draw' },
      ];
      const grouped = groupEventsByMonth(events);
      const keys = Object.keys(grouped);
      expect(keys).toHaveLength(2);
      expect(grouped[keys[0]]).toHaveLength(2);
      expect(grouped[keys[1]]).toHaveLength(1);
    });

    it('returns empty object for empty input', () => {
      expect(groupEventsByMonth([])).toEqual({});
    });
  });

  // ── Audit action labels ─────────────────────────────────────────────────────

  describe('AUDIT_ACTION_LABELS', () => {
    it('has labels for all Phase 7 audit actions', () => {
      const phase7Actions = [
        'DRAW_EVENT_CREATED', 'DRAW_EVENT_UPDATED', 'DRAW_AUTHORIZED',
        'DRAW_SNAPSHOT_TAKEN', 'DRAW_EXECUTED', 'DRAW_RESULT_PUBLISHED',
        'DRAW_WINNER_VERIFIED', 'DRAW_CLAIM_SUBMITTED',
      ];
      phase7Actions.forEach((action) => {
        expect(AUDIT_ACTION_LABELS[action]).toBeDefined();
        expect(AUDIT_ACTION_LABELS[action].length).toBeGreaterThan(0);
      });
    });
  });

  // ── Status badge mapping ────────────────────────────────────────────────────

  describe('STATUS_BADGE_CLASS', () => {
    it('maps all four draw event statuses', () => {
      ['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED'].forEach((s) => {
        expect(STATUS_BADGE_CLASS[s]).toBeDefined();
      });
    });

    it('LIVE status has red styling', () => {
      expect(STATUS_BADGE_CLASS.LIVE).toContain('red');
    });

    it('COMPLETED status has emerald styling', () => {
      expect(STATUS_BADGE_CLASS.COMPLETED).toContain('emerald');
    });
  });

  // ── Snapshot hash verification ──────────────────────────────────────────────

  describe('snapshot hash verification', () => {
    it('verifies a matching hash', () => {
      const ids = ['t-1', 't-2', 't-3'];
      const recorded = computeTicketPoolHash(ids);
      const claimed  = computeTicketPoolHash(ids);
      expect(recorded === claimed).toBe(true);
    });

    it('detects a tampered hash', () => {
      const ids = ['t-1', 't-2', 't-3'];
      const recorded = computeTicketPoolHash(ids);
      const tampered = computeTicketPoolHash(['t-1', 't-2']); // one ticket removed
      expect(recorded === tampered).toBe(false);
    });

    it('detects hash with extra ticket added', () => {
      const original = computeTicketPoolHash(['t-1', 't-2']);
      const withExtra = computeTicketPoolHash(['t-1', 't-2', 't-extra']);
      expect(original === withExtra).toBe(false);
    });
  });
});
