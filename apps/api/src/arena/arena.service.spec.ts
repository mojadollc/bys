import { Test } from '@nestjs/testing';
import { ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { ArenaService } from './arena.service';
import { PrismaService } from '../common/prisma.service';
import { AuditService } from '../admin/audit.service';
import { NotificationService } from '../notification/notification.service';

const CTX = { adminId: 'admin-1', ipAddress: '127.0.0.1' };

function makeTicketHash(ids: string[]) {
  return createHash('sha256').update([...ids].sort().join(',')).digest('hex');
}

function makeWitnessHash(name: string, eventId: string, iso: string) {
  return createHash('sha256').update(`${name}:${eventId}:${iso}`).digest('hex');
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyMock = { [k: string]: any };

describe('ArenaService', () => {
  let service: ArenaService;
  let p: AnyMock;
  let mockAudit: { log: jest.Mock };
  let mockNotifications: { createForUser: jest.Mock };

  beforeEach(async () => {
    mockAudit = { log: jest.fn().mockResolvedValue({}) };
    mockNotifications = { createForUser: jest.fn().mockResolvedValue({}) };

    p = {
      drawEvent:       { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
      drawSnapshot:    { create: jest.fn(), findUnique: jest.fn() },
      witnessApproval: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      drawMechanic:    { findUnique: jest.fn(), create: jest.fn() },
      raffle:          { findUnique: jest.fn(), update: jest.fn() },
      ticket:          { findMany: jest.fn() },
      draw:            { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      liveDrawPick:    { findMany: jest.fn().mockResolvedValue([]), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), deleteMany: jest.fn() },
      winnerClaim:     { findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), findMany: jest.fn() },
      $transaction:    jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ArenaService,
        { provide: PrismaService, useValue: p },
        { provide: AuditService, useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get(ArenaService);
  });

  // ── Draw Event creation ───────────────────────────────────────────────────

  describe('createEvent', () => {
    it('creates a draw event and writes audit log', async () => {
      p.raffle.findUnique.mockResolvedValue({ id: 'r1' });
      p.drawEvent.findUnique.mockResolvedValue(null);
      p.drawEvent.create.mockResolvedValue({ id: 'ev1', raffleId: 'r1' });

      const result = await service.createEvent('r1', 'BYS Draw', '', new Date('2025-12-01'), 'yt123', CTX);

      expect(result.id).toBe('ev1');
      expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_EVENT_CREATED', 'DrawEvent', 'ev1', null, expect.any(Object));
    });

    it('throws NotFoundException if raffle not found', async () => {
      p.raffle.findUnique.mockResolvedValue(null);
      await expect(service.createEvent('bad', 'T', '', new Date(), undefined, CTX))
        .rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if draw event already exists for raffle', async () => {
      p.raffle.findUnique.mockResolvedValue({ id: 'r1' });
      p.drawEvent.findUnique.mockResolvedValue({ id: 'ev-existing' });
      await expect(service.createEvent('r1', 'T', '', new Date(), undefined, CTX))
        .rejects.toThrow(BadRequestException);
    });
  });

  // ── Snapshot ──────────────────────────────────────────────────────────────

  describe('takeSnapshot', () => {
    it('computes correct SHA-256 hash of sorted ticket IDs', async () => {
      const tickets = [
        { id: 'ticket-b', userId: 'u1' },
        { id: 'ticket-a', userId: 'u2' },
        { id: 'ticket-c', userId: 'u1' },
      ];
      p.drawEvent.findUnique.mockResolvedValue({ id: 'ev1', raffleId: 'r1' });
      p.ticket.findMany.mockResolvedValue(tickets);
      p.drawSnapshot.create.mockImplementation((args: AnyMock) =>
        Promise.resolve({ id: 'snap1', ...args.data }),
      );

      const snap = await service.takeSnapshot('ev1', CTX);

      const expectedHash = makeTicketHash(['ticket-b', 'ticket-a', 'ticket-c']);
      expect(snap.ticketPoolHash).toBe(expectedHash);
      expect(snap.ticketCount).toBe(3);
      expect(snap.participantCount).toBe(2);
    });

    it('throws NotFoundException if draw event not found', async () => {
      p.drawEvent.findUnique.mockResolvedValue(null);
      await expect(service.takeSnapshot('bad', CTX)).rejects.toThrow(NotFoundException);
    });
  });

  describe('verifySnapshot', () => {
    it('returns match=true when hash matches', async () => {
      p.drawSnapshot.findUnique.mockResolvedValue({ id: 's1', ticketPoolHash: 'abc123' });
      const result = await service.verifySnapshot('s1', 'abc123');
      expect(result.match).toBe(true);
    });

    it('returns match=false when hash differs', async () => {
      p.drawSnapshot.findUnique.mockResolvedValue({ id: 's1', ticketPoolHash: 'real-hash' });
      const result = await service.verifySnapshot('s1', 'tampered-hash');
      expect(result.match).toBe(false);
      expect(result.recorded).toBe('real-hash');
    });
  });

  // ── Witnesses ─────────────────────────────────────────────────────────────

  describe('addWitness', () => {
    it('creates witness with deterministic 64-char signature hash', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ id: 'ev1' });
      p.witnessApproval.create.mockImplementation((args: AnyMock) =>
        Promise.resolve({ id: 'w1', ...args.data }),
      );

      const witness = await service.addWitness('ev1', 'Jane Smith', 'Legal Counsel');

      expect(witness.witnessName).toBe('Jane Smith');
      expect(witness.witnessRole).toBe('Legal Counsel');
      expect(witness.signatureHash).toHaveLength(64);
      expect(witness.status).toBe('PENDING');
    });

    it('throws NotFoundException if draw event not found', async () => {
      p.drawEvent.findUnique.mockResolvedValue(null);
      await expect(service.addWitness('bad', 'X', 'Y')).rejects.toThrow(NotFoundException);
    });
  });

  describe('approveWitness', () => {
    it('sets status to APPROVED', async () => {
      p.witnessApproval.findUnique.mockResolvedValue({ id: 'w1', status: 'PENDING' });
      p.witnessApproval.update.mockResolvedValue({ id: 'w1', status: 'APPROVED' });

      const result = await service.approveWitness('w1', CTX);
      expect(result.status).toBe('APPROVED');
    });

    it('throws NotFoundException if witness not found', async () => {
      p.witnessApproval.findUnique.mockResolvedValue(null);
      await expect(service.approveWitness('bad', CTX)).rejects.toThrow(NotFoundException);
    });
  });

  // ── Draw Mechanic ─────────────────────────────────────────────────────────

  describe('recordMechanic', () => {
    it('records mechanic and writes DRAW_AUTHORIZED audit', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ id: 'ev1' });
      p.drawMechanic.findUnique.mockResolvedValue(null);
      p.drawMechanic.create.mockResolvedValue({ id: 'm1', legalAuthRef: 'AUTH-2025-001' });

      const result = await service.recordMechanic('ev1', 'AUTH-2025-001', 'Random number draw', CTX);

      expect(result.legalAuthRef).toBe('AUTH-2025-001');
      expect(mockAudit.log).toHaveBeenCalledWith(
        CTX, 'DRAW_AUTHORIZED', 'DrawMechanic', 'm1', null,
        expect.objectContaining({ legalAuthRef: 'AUTH-2025-001' }),
      );
    });

    it('throws BadRequestException if mechanic already recorded', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ id: 'ev1' });
      p.drawMechanic.findUnique.mockResolvedValue({ id: 'm-existing' });
      await expect(service.recordMechanic('ev1', 'X', 'Y', CTX)).rejects.toThrow(BadRequestException);
    });
  });

  // ── Draw Execution Gate ───────────────────────────────────────────────────

  describe('executeDraw — gate checks', () => {
    const baseEvent = {
      id: 'ev1', raffleId: 'r1', status: 'SCHEDULED',
      mechanic: { legalAuthRef: 'AUTH-001', mechanicDesc: 'Random draw' },
      witnesses: [{ id: 'w1', status: 'APPROVED' }],
      snapshots: [{ id: 'snap1', createdAt: new Date() }],
      liveDrawPicks: [],
    };

    it('blocks execution when no mechanic recorded', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ ...baseEvent, mechanic: null });
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(ForbiddenException);
    });

    it('blocks execution when no approved witnesses', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ ...baseEvent, witnesses: [] });
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(ForbiddenException);
    });

    it('blocks execution when no snapshot taken', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ ...baseEvent, snapshots: [] });
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(ForbiddenException);
    });

    it('blocks execution when raffle is not ACTIVE', async () => {
      p.drawEvent.findUnique.mockResolvedValue(baseEvent);
      p.raffle.findUnique.mockResolvedValue({ id: 'r1', status: 'DRAFT' });
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(BadRequestException);
    });

    it('blocks execution when no paid tickets exist', async () => {
      p.drawEvent.findUnique.mockResolvedValue(baseEvent);
      p.raffle.findUnique.mockResolvedValue({ id: 'r1', status: 'ACTIVE' });
      p.draw.findUnique.mockResolvedValue(null);
      p.ticket.findMany.mockResolvedValue([]);
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(BadRequestException);
    });

    it('blocks if draw already executed (COMPLETED)', async () => {
      p.drawEvent.findUnique.mockResolvedValue({ ...baseEvent, status: 'COMPLETED' });
      await expect(service.executeDraw('ev1', CTX)).rejects.toThrow(BadRequestException);
    });

    it('executes draw when all gates pass, writes audit + notification', async () => {
      const tickets = [
        { id: 't1', userId: 'u1', ticketNumber: 42 },
        { id: 't2', userId: 'u2', ticketNumber: 99 },
      ];
      p.drawEvent.findUnique.mockResolvedValue(baseEvent);
      p.raffle.findUnique.mockResolvedValue({ id: 'r1', status: 'ACTIVE', title: 'BYS Raffle' });
      p.draw.findUnique.mockResolvedValue(null); // no existing draw — proceed with creation
      p.ticket.findMany.mockResolvedValue(tickets);
      p.$transaction.mockImplementation(async (fn: (tx: AnyMock) => Promise<unknown>) => {
        p.draw.create.mockResolvedValue({ id: 'd1', raffleId: 'r1', winnerId: 'u1', winningTicketId: 't1' });
        p.raffle.update.mockResolvedValue({});
        p.drawEvent.update.mockResolvedValue({});
        return fn(p);
      });

      const draw = await service.executeDraw('ev1', CTX);

      expect(draw.id).toBe('d1');
      expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_EXECUTED', 'Draw', 'd1', null, expect.any(Object));
      expect(mockNotifications.createForUser).toHaveBeenCalled();
    });
  });

  // ── Result Publication ────────────────────────────────────────────────────

  describe('publishResult', () => {
    it('sets resultPublishedAt and writes audit', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', resultPublishedAt: null });
      p.draw.update.mockResolvedValue({
        id: 'd1', resultPublishedAt: new Date(),
        winningTicket: { user: { id: 'u1', name: 'Alice' } },
        raffle: { id: 'r1', title: 'BYS Raffle' },
      });

      const result = await service.publishResult('d1', CTX);

      expect(result.resultPublishedAt).toBeDefined();
      expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_RESULT_PUBLISHED', 'Draw', 'd1', null, expect.any(Object));
    });

    it('throws BadRequestException if result already published', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', resultPublishedAt: new Date() });
      await expect(service.publishResult('d1', CTX)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPublicResult', () => {
    it('returns result when published', async () => {
      p.draw.findUnique.mockResolvedValue({
        raffleId: 'r1',
        resultPublishedAt: new Date(),
        verificationStatus: 'VERIFIED',
        mechanicRef: 'AUTH-001',
        drawnAt: new Date(),
        winningTicket: { ticketNumber: 42, user: { name: 'Alice' } },
        raffle: { id: 'r1', title: 'BYS Raffle', prizeDescription: 'Ferrari' },
      });

      const result = await service.getPublicResult('r1');
      expect(result.winnerName).toBe('Alice');
      expect(result.winningTicketNumber).toBe(42);
      expect(result.mechanicRef).toBe('AUTH-001');
    });

    it('throws ForbiddenException when result not yet published', async () => {
      p.draw.findUnique.mockResolvedValue({
        raffleId: 'r1', resultPublishedAt: null,
        winningTicket: { ticketNumber: 1, user: { name: 'Bob' } },
        raffle: { id: 'r1', title: 'T', prizeDescription: 'P' },
      });
      await expect(service.getPublicResult('r1')).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when no draw exists', async () => {
      p.draw.findUnique.mockResolvedValue(null);
      await expect(service.getPublicResult('r1')).rejects.toThrow(NotFoundException);
    });
  });

  // ── Winner Verification ───────────────────────────────────────────────────

  describe('verifyWinner', () => {
    it('sets verificationStatus to VERIFIED and writes audit', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', verificationStatus: 'UNVERIFIED' });
      p.draw.update.mockResolvedValue({ id: 'd1', verificationStatus: 'VERIFIED' });

      const result = await service.verifyWinner('d1', CTX);
      expect(result.verificationStatus).toBe('VERIFIED');
      expect(mockAudit.log).toHaveBeenCalledWith(
        CTX, 'DRAW_WINNER_VERIFIED', 'Draw', 'd1',
        { verificationStatus: 'UNVERIFIED' }, { verificationStatus: 'VERIFIED' },
      );
    });

    it('throws NotFoundException if draw not found', async () => {
      p.draw.findUnique.mockResolvedValue(null);
      await expect(service.verifyWinner('bad', CTX)).rejects.toThrow(NotFoundException);
    });
  });

  // ── Winner Claims ─────────────────────────────────────────────────────────

  describe('submitClaim', () => {
    it('creates claim for the winner', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', winnerId: 'u1', resultPublishedAt: new Date() });
      p.winnerClaim.findUnique.mockResolvedValue(null);
      p.winnerClaim.create.mockResolvedValue({ id: 'c1', status: 'PENDING' });

      const claim = await service.submitClaim('d1', 'u1', 'Alice', 'alice@bys.com', '+65 9000 0000', 'NRIC-123', undefined);
      expect(claim.status).toBe('PENDING');
    });

    it('throws ForbiddenException if non-winner tries to claim', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', winnerId: 'u1', resultPublishedAt: new Date() });
      await expect(service.submitClaim('d1', 'u-other', 'Bob', 'b@b.com', '+65', 'ID', undefined))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException if result not yet published', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', winnerId: 'u1', resultPublishedAt: null });
      await expect(service.submitClaim('d1', 'u1', 'Alice', 'a@a.com', '+65', 'ID', undefined))
        .rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if claim already submitted', async () => {
      p.draw.findUnique.mockResolvedValue({ id: 'd1', winnerId: 'u1', resultPublishedAt: new Date() });
      p.winnerClaim.findUnique.mockResolvedValue({ id: 'c-existing' });
      await expect(service.submitClaim('d1', 'u1', 'Alice', 'a@a.com', '+65', 'ID', undefined))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('reviewClaim', () => {
    it('approves a claim and writes audit', async () => {
      p.winnerClaim.findUnique.mockResolvedValue({ id: 'c1', status: 'PENDING' });
      p.winnerClaim.update.mockResolvedValue({ id: 'c1', status: 'APPROVED' });

      const result = await service.reviewClaim('c1', 'APPROVED', 'ID verified', CTX);
      expect(result.status).toBe('APPROVED');
      expect(mockAudit.log).toHaveBeenCalledWith(
        CTX, 'DRAW_CLAIM_SUBMITTED', 'WinnerClaim', 'c1',
        expect.any(Object), expect.any(Object),
      );
    });

    it('rejects a claim', async () => {
      p.winnerClaim.findUnique.mockResolvedValue({ id: 'c1', status: 'PENDING' });
      p.winnerClaim.update.mockResolvedValue({ id: 'c1', status: 'REJECTED' });

      const result = await service.reviewClaim('c1', 'REJECTED', 'ID mismatch', CTX);
      expect(result.status).toBe('REJECTED');
    });

    it('throws NotFoundException if claim not found', async () => {
      p.winnerClaim.findUnique.mockResolvedValue(null);
      await expect(service.reviewClaim('bad', 'APPROVED', '', CTX)).rejects.toThrow(NotFoundException);
    });
  });

  // ── Signature hash determinism ────────────────────────────────────────────

  describe('witness signature hash', () => {
    it('produces consistent 64-char hex from same inputs', () => {
      const h1 = makeWitnessHash('Jane Smith', 'ev1', '2025-12-01T10:00:00.000Z');
      const h2 = makeWitnessHash('Jane Smith', 'ev1', '2025-12-01T10:00:00.000Z');
      expect(h1).toBe(h2);
      expect(h1).toHaveLength(64);
    });

    it('produces different hash for different witness name', () => {
      const h1 = makeWitnessHash('Jane Smith', 'ev1', '2025-12-01T10:00:00.000Z');
      const h2 = makeWitnessHash('John Doe', 'ev1', '2025-12-01T10:00:00.000Z');
      expect(h1).not.toBe(h2);
    });

    it('produces different hash for different event ID', () => {
      const h1 = makeWitnessHash('Jane Smith', 'ev1', '2025-12-01T10:00:00.000Z');
      const h2 = makeWitnessHash('Jane Smith', 'ev2', '2025-12-01T10:00:00.000Z');
      expect(h1).not.toBe(h2);
    });
  });

  // ── Ticket pool hash determinism ──────────────────────────────────────────

  describe('ticket pool hash', () => {
    it('is order-independent (sorted before hashing)', () => {
      const h1 = makeTicketHash(['t-c', 't-a', 't-b']);
      const h2 = makeTicketHash(['t-a', 't-b', 't-c']);
      expect(h1).toBe(h2);
    });

    it('changes when ticket set changes', () => {
      const h1 = makeTicketHash(['t-a', 't-b']);
      const h2 = makeTicketHash(['t-a', 't-b', 't-c']);
      expect(h1).not.toBe(h2);
    });

    it('produces 64-char hex string', () => {
      expect(makeTicketHash(['t-a'])).toHaveLength(64);
    });
  });
});
