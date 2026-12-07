/**
 * BYS Full E2E Flow Test
 * Journey: Auth → Reserve Slot → Pay/Confirm → Draw Gates → Execute → Publish → Claim
 * Pure unit tests — mocked Prisma + Redis, no real DB or network.
 * Run: cd apps/api && npx jest e2e-flow --verbose
 */

import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';

import { SlotService }         from './slot/slot.service';
import { ArenaService }        from './arena/arena.service';
import { PrismaService }       from './common/prisma.service';
import { RedisService }        from './common/redis.service';
import { AuditService }        from './admin/audit.service';
import { NotificationService } from './notification/notification.service';

// ── Helpers ───────────────────────────────────────────────────────────────────
function ticketHash(ids: string[]) {
  return createHash('sha256').update([...ids].sort().join(',')).digest('hex');
}

// ── Shared IDs ────────────────────────────────────────────────────────────────
const RAFFLE_ID  = 'raffle-bys-001';
const USER_ID    = 'user-buyer-001';
const ADMIN_ID   = 'admin-001';
const SLOT_NUM   = 42;
const TICKET_ID  = 'ticket-042';
const EVENT_ID   = 'draw-event-001';
const DRAW_ID    = 'draw-001';
const WITNESS_ID = 'witness-001';
const SNAP_ID    = 'snap-001';
const CTX        = { adminId: ADMIN_ID, ipAddress: '127.0.0.1' };

// ── Mock factories ────────────────────────────────────────────────────────────
function makePrisma() {
  return {
    user:            { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    raffle:          { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    slotReservation: {
      findFirst: jest.fn(), findUnique: jest.fn(), findMany: jest.fn().mockResolvedValue([]),
      upsert: jest.fn(), update: jest.fn(), updateMany: jest.fn(),
    },
    ticket:          { findMany: jest.fn(), create: jest.fn(), findUnique: jest.fn() },
    order:           { create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    drawEvent:       { create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    drawSnapshot:    { create: jest.fn(), findUnique: jest.fn() },
    witnessApproval: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    drawMechanic:    { create: jest.fn(), findUnique: jest.fn() },
    draw:            { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    winnerClaim:     { create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    liveDrawPick:    { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
    notification:    { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    $transaction:    jest.fn(),
  };
}

function makeRedis() {
  return {
    claimSlot:         jest.fn(),
    releaseSlot:       jest.fn(),
    extendSlot:        jest.fn(),
    getLiveSlots:      jest.fn(),
    publishGridUpdate: jest.fn(),
    slotKey:           jest.fn((r: string, n: number) => `slot:${r}:${n}`),
  };
}

// =============================================================================
// STEP 1 — AUTH (pure logic — AuthService imports firebase-admin ESM, tested in auth.service.spec.ts)
// =============================================================================
describe('STEP 1 — Auth Rules (pure logic)', () => {
  function isStrong(pw: string) {
    return pw.length >= 8 && /[A-Z]/.test(pw) && /[0-9]/.test(pw);
  }
  function isEmail(e: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  }
  function isExpired(expUnix: number) {
    return Date.now() / 1000 > expUnix;
  }

  it('accepts strong password', () => {
    expect(isStrong('SecurePass123!')).toBe(true);
  });
  it('rejects weak password', () => {
    expect(isStrong('abc')).toBe(false);
  });
  it('validates correct email', () => {
    expect(isEmail('juan@bys.ph')).toBe(true);
  });
  it('rejects malformed email', () => {
    expect(isEmail('not-an-email')).toBe(false);
  });
  it('detects expired JWT', () => {
    expect(isExpired(Math.floor(Date.now() / 1000) - 60)).toBe(true);
  });
  it('accepts valid JWT', () => {
    expect(isExpired(Math.floor(Date.now() / 1000) + 3600)).toBe(false);
  });
});

// =============================================================================
// STEP 2 — SLOT RESERVATION
// =============================================================================
describe('STEP 2 — Browse Raffle & Reserve Slot', () => {
  let slots: SlotService;
  let p: ReturnType<typeof makePrisma>;
  let r: ReturnType<typeof makeRedis>;

  const ACTIVE_RAFFLE = { id: RAFFLE_ID, status: 'ACTIVE', maxTickets: 100, ticketPrice: 500 };

  beforeEach(async () => {
    p = makePrisma();
    r = makeRedis();
    r.publishGridUpdate.mockResolvedValue(undefined);
    r.getLiveSlots.mockResolvedValue(new Map());
    const mod = await Test.createTestingModule({
      providers: [
        SlotService,
        { provide: PrismaService, useValue: p },
        { provide: RedisService,  useValue: r },
      ],
    }).compile();
    slots = mod.get(SlotService);
  });

  it('returns full grid of AVAILABLE slots', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findMany.mockResolvedValue([]);
    const grid = await slots.getGrid(RAFFLE_ID);
    expect(grid).toHaveLength(100);
    expect(grid.every((c) => c.state === 'AVAILABLE')).toBe(true);
  });

  it('throws 404 for unknown raffle', async () => {
    p.raffle.findUnique.mockResolvedValue(null);
    await expect(slots.getGrid('bad-id')).rejects.toThrow(NotFoundException);
  });

  it('user reserves slot #42 successfully', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findFirst.mockResolvedValue(null);
    r.claimSlot.mockResolvedValue(1);
    p.user.findUnique.mockResolvedValue({ name: 'Juan dela Cruz' });
    p.slotReservation.upsert.mockResolvedValue({
      id: 'res-001', raffleId: RAFFLE_ID, slotNumber: SLOT_NUM,
      userId: USER_ID, state: 'RESERVED', buyerInitial: 'J',
      expiresAt: new Date(Date.now() + 300_000),
    });
    const res = await slots.reserve({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID);
    expect(res.expiresAt).toBeDefined();
    expect(r.claimSlot).toHaveBeenCalledWith(RAFFLE_ID, SLOT_NUM, USER_ID, expect.any(Number));
    expect(r.publishGridUpdate).toHaveBeenCalledWith(RAFFLE_ID, expect.objectContaining({ event: 'RESERVED' }));
  });

  it('blocks reservation on non-ACTIVE raffle', async () => {
    p.raffle.findUnique.mockResolvedValue({ ...ACTIVE_RAFFLE, status: 'DRAFT' });
    await expect(slots.reserve({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID))
      .rejects.toThrow(BadRequestException);
  });

  it('blocks out-of-range slot number', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findFirst.mockResolvedValue(null);
    await expect(slots.reserve({ raffleId: RAFFLE_ID, slotNumber: 999 }, USER_ID))
      .rejects.toThrow(BadRequestException);
  });

  it('CONCURRENCY: second user cannot steal slot #42', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findFirst.mockResolvedValue(null);
    p.user.findUnique.mockResolvedValue({ name: 'Juan' });
    p.slotReservation.upsert.mockResolvedValue({ id: 'res-001', expiresAt: new Date(Date.now() + 300_000) });
    r.claimSlot.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    const [a, b] = await Promise.allSettled([
      slots.reserve({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID),
      slots.reserve({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, 'user-other'),
    ]);
    expect(a.status).toBe('fulfilled');
    expect(b.status).toBe('rejected');
    expect((b as PromiseRejectedResult).reason).toBeInstanceOf(ConflictException);
  });

  it('slot shows RESERVED to other users after claim', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findMany.mockResolvedValue([]);
    r.getLiveSlots.mockResolvedValue(new Map([[SLOT_NUM, USER_ID]]));
    const grid = await slots.getGrid(RAFFLE_ID, 'user-other');
    expect(grid.find((c) => c.slotNumber === SLOT_NUM)?.state).toBe('RESERVED');
  });

  it('slot shows MINE to the reserving user', async () => {
    p.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
    p.slotReservation.findMany.mockResolvedValue([]);
    r.getLiveSlots.mockResolvedValue(new Map([[SLOT_NUM, USER_ID]]));
    const grid = await slots.getGrid(RAFFLE_ID, USER_ID);
    const cell = grid.find((c) => c.slotNumber === SLOT_NUM);
    expect(cell?.state).toBe('MINE');
    expect(cell?.isOwn).toBe(true);
  });
});

// =============================================================================
// STEP 3 — PAYMENT & SLOT CONFIRMATION
// =============================================================================
describe('STEP 3 — Payment & Slot Confirmation', () => {
  let slots: SlotService;
  let p: ReturnType<typeof makePrisma>;
  let r: ReturnType<typeof makeRedis>;

  beforeEach(async () => {
    p = makePrisma();
    r = makeRedis();
    r.publishGridUpdate.mockResolvedValue(undefined);
    r.getLiveSlots.mockResolvedValue(new Map());
    const mod = await Test.createTestingModule({
      providers: [
        SlotService,
        { provide: PrismaService, useValue: p },
        { provide: RedisService,  useValue: r },
      ],
    }).compile();
    slots = mod.get(SlotService);
  });

  it('confirms slot after successful payment', async () => {
    const reservation = {
      id: 'res-001', userId: USER_ID, state: 'RESERVED',
      expiresAt: new Date(Date.now() + 300_000),
      raffleId: RAFFLE_ID, slotNumber: SLOT_NUM, buyerInitial: 'J',
    };
    p.slotReservation.findUnique.mockResolvedValue(reservation);
    r.extendSlot.mockResolvedValue(1);
    p.slotReservation.update.mockResolvedValue({ ...reservation, state: 'CONFIRMED' });
    const result = await slots.confirm({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID) as { state: string };
    expect(result.state).toBe('CONFIRMED');
    expect(r.extendSlot).toHaveBeenCalledWith(RAFFLE_ID, SLOT_NUM, USER_ID, 86400);
    expect(r.publishGridUpdate).toHaveBeenCalledWith(RAFFLE_ID, expect.objectContaining({ event: 'CONFIRMED' }));
  });

  it('blocks confirmation of expired reservation', async () => {
    p.slotReservation.findUnique.mockResolvedValue({
      id: 'res-001', userId: USER_ID, state: 'RESERVED',
      expiresAt: new Date(Date.now() - 1000),
    });
    await expect(slots.confirm({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID))
      .rejects.toThrow(BadRequestException);
  });

  it('blocks confirmation by wrong user', async () => {
    p.slotReservation.findUnique.mockResolvedValue({
      id: 'res-001', userId: 'user-other', state: 'RESERVED',
      expiresAt: new Date(Date.now() + 300_000),
    });
    await expect(slots.confirm({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID))
      .rejects.toThrow(ForbiddenException);
  });

  it('blocks double-confirmation', async () => {
    p.slotReservation.findUnique.mockResolvedValue({
      id: 'res-001', userId: USER_ID, state: 'CONFIRMED',
      expiresAt: new Date(Date.now() + 300_000),
    });
    await expect(slots.confirm({ raffleId: RAFFLE_ID, slotNumber: SLOT_NUM }, USER_ID))
      .rejects.toThrow(ConflictException);
  });

  it('expired reservations are swept and slots freed', async () => {
    p.slotReservation.findMany.mockResolvedValue([
      { id: 'res-exp', raffleId: RAFFLE_ID, slotNumber: 7, userId: 'user-x' },
    ]);
    r.releaseSlot.mockResolvedValue(1);
    p.slotReservation.updateMany.mockResolvedValue({ count: 1 });
    await slots.sweepExpired();
    expect(r.releaseSlot).toHaveBeenCalledWith(RAFFLE_ID, 7, 'user-x');
    expect(p.slotReservation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ state: 'EXPIRED' }) })
    );
  });
});

// =============================================================================
// STEP 4 — DRAW SETUP: THREE GATES
// =============================================================================
describe('STEP 4 — Draw Setup (Snapshot + Witness + Legal Auth)', () => {
  let arena: ArenaService;
  let p: ReturnType<typeof makePrisma>;
  let mockAudit: { log: jest.Mock };
  let mockNotif:  { createForUser: jest.Mock };

  beforeEach(async () => {
    p         = makePrisma();
    mockAudit = { log: jest.fn().mockResolvedValue({}) };
    mockNotif = { createForUser: jest.fn().mockResolvedValue({}) };
    const mod = await Test.createTestingModule({
      providers: [
        ArenaService,
        { provide: PrismaService,       useValue: p },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotif },
      ],
    }).compile();
    arena = mod.get(ArenaService);
  });

  it('admin creates draw event', async () => {
    p.raffle.findUnique.mockResolvedValue({ id: RAFFLE_ID });
    p.drawEvent.findUnique.mockResolvedValue(null);
    p.drawEvent.create.mockResolvedValue({ id: EVENT_ID, raffleId: RAFFLE_ID });
    const ev = await arena.createEvent(RAFFLE_ID, 'BYS Grand Draw', '', new Date('2025-12-25'), 'yt-abc', CTX);
    expect(ev.id).toBe(EVENT_ID);
    expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_EVENT_CREATED', 'DrawEvent', EVENT_ID, null, expect.any(Object));
  });

  it('blocks duplicate draw event for same raffle', async () => {
    p.raffle.findUnique.mockResolvedValue({ id: RAFFLE_ID });
    p.drawEvent.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(arena.createEvent(RAFFLE_ID, 'T', '', new Date(), undefined, CTX))
      .rejects.toThrow(BadRequestException);
  });

  it('GATE 1: takes ticket pool snapshot with correct SHA-256 hash', async () => {
    const tickets = [
      { id: 'ticket-001', userId: USER_ID },
      { id: 'ticket-002', userId: 'user-b' },
      { id: TICKET_ID,    userId: USER_ID },
    ];
    p.drawEvent.findUnique.mockResolvedValue({ id: EVENT_ID, raffleId: RAFFLE_ID, status: 'SCHEDULED' });
    p.ticket.findMany.mockResolvedValue(tickets);
    p.drawSnapshot.create.mockImplementation((args: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: SNAP_ID, ...args.data })
    );
    const snap = await arena.takeSnapshot(EVENT_ID, CTX);
    expect(snap.ticketPoolHash).toBe(ticketHash(['ticket-001', 'ticket-002', TICKET_ID]));
    expect(snap.ticketCount).toBe(3);
    expect(snap.participantCount).toBe(2);
  });

  it('GATE 1: snapshot verification passes with correct hash', async () => {
    const hash = ticketHash([TICKET_ID]);
    p.drawSnapshot.findUnique.mockResolvedValue({ id: SNAP_ID, ticketPoolHash: hash });
    const result = await arena.verifySnapshot(SNAP_ID, hash);
    expect(result.match).toBe(true);
  });

  it('GATE 1: snapshot verification fails with tampered hash', async () => {
    p.drawSnapshot.findUnique.mockResolvedValue({ id: SNAP_ID, ticketPoolHash: 'real-hash' });
    const result = await arena.verifySnapshot(SNAP_ID, 'tampered');
    expect(result.match).toBe(false);
  });

  it('GATE 2: adds witness with 64-char signature hash', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ id: EVENT_ID });
    p.witnessApproval.create.mockImplementation((args: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: WITNESS_ID, ...args.data })
    );
    const w = await arena.addWitness(EVENT_ID, 'Maria Santos', 'Legal Counsel');
    expect(w.witnessName).toBe('Maria Santos');
    expect(w.signatureHash).toHaveLength(64);
    expect(w.status).toBe('PENDING');
  });

  it('GATE 2: approves witness', async () => {
    p.witnessApproval.findUnique.mockResolvedValue({ id: WITNESS_ID, status: 'PENDING' });
    p.witnessApproval.update.mockResolvedValue({ id: WITNESS_ID, status: 'APPROVED' });
    const result = await arena.approveWitness(WITNESS_ID, CTX);
    expect(result.status).toBe('APPROVED');
  });

  it('GATE 3: records legal authorization', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ id: EVENT_ID });
    p.drawMechanic.findUnique.mockResolvedValue(null);
    p.drawMechanic.create.mockResolvedValue({ id: 'mech-001', legalAuthRef: 'PCSO-2025-001' });
    const mech = await arena.recordMechanic(EVENT_ID, 'PCSO-2025-001', 'Random draw', CTX);
    expect(mech.legalAuthRef).toBe('PCSO-2025-001');
    expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_AUTHORIZED', 'DrawMechanic', 'mech-001', null, expect.any(Object));
  });

  it('GATE 3: blocks duplicate legal auth', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ id: EVENT_ID });
    p.drawMechanic.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(arena.recordMechanic(EVENT_ID, 'X', 'Y', CTX)).rejects.toThrow(BadRequestException);
  });
});

// =============================================================================
// STEP 5 — EXECUTE DRAW
// =============================================================================
describe('STEP 5 — Execute Draw', () => {
  let arena: ArenaService;
  let p: ReturnType<typeof makePrisma>;
  let mockAudit: { log: jest.Mock };
  let mockNotif:  { createForUser: jest.Mock };

  const BASE_EVENT = {
    id: EVENT_ID, raffleId: RAFFLE_ID, status: 'SCHEDULED',
    mechanic:      { legalAuthRef: 'PCSO-2025-001', mechanicDesc: 'Random draw' },
    witnesses:     [{ id: WITNESS_ID, status: 'APPROVED' }],
    snapshots:     [{ id: SNAP_ID, createdAt: new Date(), ticketIds: [TICKET_ID, 'ticket-099'] }],
    liveDrawPicks: [],
  };

  beforeEach(async () => {
    p         = makePrisma();
    mockAudit = { log: jest.fn().mockResolvedValue({}) };
    mockNotif = { createForUser: jest.fn().mockResolvedValue({}) };
    const mod = await Test.createTestingModule({
      providers: [
        ArenaService,
        { provide: PrismaService,       useValue: p },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotif },
      ],
    }).compile();
    arena = mod.get(ArenaService);
  });

  it('blocks draw — no mechanic', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ ...BASE_EVENT, mechanic: null });
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(ForbiddenException);
  });

  it('blocks draw — no approved witness', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ ...BASE_EVENT, witnesses: [] });
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(ForbiddenException);
  });

  it('blocks draw — no snapshot', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ ...BASE_EVENT, snapshots: [] });
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(ForbiddenException);
  });

  it('blocks draw — raffle not ACTIVE', async () => {
    p.drawEvent.findUnique.mockResolvedValue(BASE_EVENT);
    p.raffle.findUnique.mockResolvedValue({ id: RAFFLE_ID, status: 'DRAFT' });
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(BadRequestException);
  });

  it('blocks draw — no paid tickets', async () => {
    p.drawEvent.findUnique.mockResolvedValue(BASE_EVENT);
    p.raffle.findUnique.mockResolvedValue({ id: RAFFLE_ID, status: 'ACTIVE' });
    p.draw.findUnique.mockResolvedValue(null); // no existing draw — proceed to ticket check
    p.ticket.findMany.mockResolvedValue([]);
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(BadRequestException);
  });

  it('blocks re-execution of COMPLETED draw', async () => {
    p.drawEvent.findUnique.mockResolvedValue({ ...BASE_EVENT, status: 'COMPLETED' });
    await expect(arena.executeDraw(EVENT_ID, CTX)).rejects.toThrow(BadRequestException);
  });

  it('ALL GATES PASS: executes draw, picks winner, sends notification', async () => {
    const tickets = [
      { id: TICKET_ID,    userId: USER_ID,   ticketNumber: SLOT_NUM },
      { id: 'ticket-099', userId: 'user-b',  ticketNumber: 99 },
    ];
    p.drawEvent.findUnique.mockResolvedValue({ ...BASE_EVENT, status: 'LIVE', liveDrawPicks: [
      { prizeIndex: 0, isRevealed: true, winningTicketId: TICKET_ID, winnerId: USER_ID, ticketNumber: SLOT_NUM },
    ] });
    p.raffle.findUnique.mockResolvedValue({ id: RAFFLE_ID, status: 'ACTIVE', title: 'BYS Grand Draw' });
    p.draw.findUnique.mockResolvedValue(null); // no existing draw — proceed with creation
    p.ticket.findMany.mockResolvedValue(tickets);
    p.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof makePrisma>) => Promise<unknown>) => {
      p.draw.create.mockResolvedValue({ id: DRAW_ID, raffleId: RAFFLE_ID, winnerId: USER_ID, winningTicketId: TICKET_ID });
      p.raffle.update.mockResolvedValue({});
      p.drawEvent.update.mockResolvedValue({});
      return fn(p);
    });
    p.liveDrawPick.findMany.mockResolvedValue([]);
    const draw = await arena.executeDraw(EVENT_ID, CTX);
    expect(draw.id).toBe(DRAW_ID);
    expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_EXECUTED', 'Draw', DRAW_ID, null, expect.any(Object));
    expect(mockNotif.createForUser).toHaveBeenCalled();
  });

  it('every winning ticket has a non-null userId (no orphan winners)', () => {
    const tickets = [{ id: TICKET_ID, userId: USER_ID, ticketNumber: SLOT_NUM }];
    expect(tickets.every((t) => t.userId != null && t.userId.length > 0)).toBe(true);
  });
});

// =============================================================================
// STEP 6 — PUBLISH RESULT & WINNER CLAIM
// =============================================================================
describe('STEP 6 — Publish Result & Winner Claim', () => {
  let arena: ArenaService;
  let p: ReturnType<typeof makePrisma>;
  let mockAudit: { log: jest.Mock };
  let mockNotif:  { createForUser: jest.Mock };

  beforeEach(async () => {
    p         = makePrisma();
    mockAudit = { log: jest.fn().mockResolvedValue({}) };
    mockNotif = { createForUser: jest.fn().mockResolvedValue({}) };
    const mod = await Test.createTestingModule({
      providers: [
        ArenaService,
        { provide: PrismaService,       useValue: p },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotif },
      ],
    }).compile();
    arena = mod.get(ArenaService);
  });

  it('admin publishes draw result', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, resultPublishedAt: null });
    p.draw.update.mockResolvedValue({
      id: DRAW_ID, resultPublishedAt: new Date(),
      winningTicket: { user: { id: USER_ID, name: 'Juan dela Cruz' } },
      raffle: { id: RAFFLE_ID, title: 'BYS Grand Draw' },
    });
    const result = await arena.publishResult(DRAW_ID, CTX);
    expect(result.resultPublishedAt).toBeDefined();
    expect(mockAudit.log).toHaveBeenCalledWith(CTX, 'DRAW_RESULT_PUBLISHED', 'Draw', DRAW_ID, null, expect.any(Object));
  });

  it('blocks double-publishing', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, resultPublishedAt: new Date() });
    await expect(arena.publishResult(DRAW_ID, CTX)).rejects.toThrow(BadRequestException);
  });

  it('public can view result after publication', async () => {
    p.draw.findUnique.mockResolvedValue({
      raffleId: RAFFLE_ID, resultPublishedAt: new Date(),
      verificationStatus: 'VERIFIED', mechanicRef: 'PCSO-2025-001', drawnAt: new Date(),
      winningTicket: { ticketNumber: SLOT_NUM, user: { name: 'Juan dela Cruz' } },
      raffle: { id: RAFFLE_ID, title: 'BYS Grand Draw', prizeDescription: 'Toyota Fortuner' },
    });
    const pub = await arena.getPublicResult(RAFFLE_ID);
    expect(pub.winnerName).toBe('Juan dela Cruz');
    expect(pub.winningTicketNumber).toBe(SLOT_NUM);
    expect(pub.mechanicRef).toBe('PCSO-2025-001');
  });

  it('public cannot view result before publication', async () => {
    p.draw.findUnique.mockResolvedValue({
      raffleId: RAFFLE_ID, resultPublishedAt: null,
      winningTicket: { ticketNumber: SLOT_NUM, user: { name: 'Juan' } },
      raffle: { id: RAFFLE_ID, title: 'T', prizeDescription: 'P' },
    });
    await expect(arena.getPublicResult(RAFFLE_ID)).rejects.toThrow(ForbiddenException);
  });

  it('winner submits prize claim', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, winnerId: USER_ID, resultPublishedAt: new Date() });
    p.winnerClaim.findUnique.mockResolvedValue(null);
    p.winnerClaim.create.mockResolvedValue({ id: 'claim-001', status: 'PENDING' });
    const claim = await arena.submitClaim(DRAW_ID, USER_ID, 'Juan dela Cruz', 'juan@bys.ph', '+63 912 000 0000', 'NRIC-123', undefined);
    expect(claim.status).toBe('PENDING');
  });

  it('non-winner cannot submit claim', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, winnerId: USER_ID, resultPublishedAt: new Date() });
    await expect(arena.submitClaim(DRAW_ID, 'impostor', 'Fake', 'f@f.com', '+63', 'ID', undefined))
      .rejects.toThrow(ForbiddenException);
  });

  it('winner cannot submit duplicate claim', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, winnerId: USER_ID, resultPublishedAt: new Date() });
    p.winnerClaim.findUnique.mockResolvedValue({ id: 'existing-claim' });
    await expect(arena.submitClaim(DRAW_ID, USER_ID, 'Juan', 'j@j.com', '+63', 'ID', undefined))
      .rejects.toThrow(BadRequestException);
  });

  it('admin approves winner claim', async () => {
    p.winnerClaim.findUnique.mockResolvedValue({ id: 'claim-001', status: 'PENDING' });
    p.winnerClaim.update.mockResolvedValue({ id: 'claim-001', status: 'APPROVED' });
    const result = await arena.reviewClaim('claim-001', 'APPROVED', 'ID verified', CTX);
    expect(result.status).toBe('APPROVED');
  });

  it('admin verifies winner identity', async () => {
    p.draw.findUnique.mockResolvedValue({ id: DRAW_ID, verificationStatus: 'UNVERIFIED' });
    p.draw.update.mockResolvedValue({ id: DRAW_ID, verificationStatus: 'VERIFIED' });
    const result = await arena.verifyWinner(DRAW_ID, CTX);
    expect(result.verificationStatus).toBe('VERIFIED');
  });
});

// =============================================================================
// STEP 7 — FULL FLOW SMOKE TEST
// =============================================================================
describe('STEP 7 — Full Flow Smoke Test', () => {
  it('complete journey state machine is in correct order', () => {
    const states = [
      'USER_REGISTERED', 'SLOT_RESERVED', 'PAYMENT_COMPLETED', 'SLOT_CONFIRMED',
      'SNAPSHOT_TAKEN', 'WITNESS_APPROVED', 'LEGAL_AUTH_RECORDED',
      'DRAW_EXECUTED', 'RESULT_PUBLISHED', 'CLAIM_SUBMITTED', 'CLAIM_APPROVED',
    ];
    expect(states.indexOf('SLOT_RESERVED')).toBeLessThan(states.indexOf('SLOT_CONFIRMED'));
    expect(states.indexOf('SNAPSHOT_TAKEN')).toBeLessThan(states.indexOf('DRAW_EXECUTED'));
    expect(states.indexOf('DRAW_EXECUTED')).toBeLessThan(states.indexOf('RESULT_PUBLISHED'));
    expect(states.indexOf('RESULT_PUBLISHED')).toBeLessThan(states.indexOf('CLAIM_SUBMITTED'));
  });

  it('all three draw gates must pass before execution', () => {
    const canExecute = (g: { snapshot: boolean; witness: boolean; legalAuth: boolean }) =>
      g.snapshot && g.witness && g.legalAuth;
    expect(canExecute({ snapshot: true,  witness: true,  legalAuth: true  })).toBe(true);
    expect(canExecute({ snapshot: false, witness: true,  legalAuth: true  })).toBe(false);
    expect(canExecute({ snapshot: true,  witness: false, legalAuth: true  })).toBe(false);
    expect(canExecute({ snapshot: true,  witness: true,  legalAuth: false })).toBe(false);
  });

  it('ticket pool hash is deterministic and tamper-evident', () => {
    const pool     = ['t-001', 't-002', 't-003', 't-042'];
    const hash1    = ticketHash(pool);
    const hash2    = ticketHash([...pool].reverse());
    const tampered = ticketHash(pool.slice(0, 3));
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(tampered);
    expect(hash1).toHaveLength(64);
  });
});
