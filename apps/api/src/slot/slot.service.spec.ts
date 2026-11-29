import { Test } from '@nestjs/testing';
import {
  BadRequestException, ConflictException,
  ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { SlotService, RESERVATION_TTL_SECONDS } from './slot.service';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  raffle: { findUnique: jest.fn() },
  slotReservation: {
    findMany:  jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    upsert:    jest.fn(),
    update:    jest.fn(),
    updateMany: jest.fn(),
  },
  user: { findUnique: jest.fn() },
};

const mockRedis = {
  claimSlot:         jest.fn(),
  releaseSlot:       jest.fn(),
  extendSlot:        jest.fn(),
  getLiveSlots:      jest.fn(),
  publishGridUpdate: jest.fn(),
  slotKey:           jest.fn((r: string, n: number) => `slot:${r}:${n}`),
};

const ACTIVE_RAFFLE = { status: 'ACTIVE', maxTickets: 100 };
const USER_A = 'user-a';
const USER_B = 'user-b';
const RAFFLE = 'raffle-1';

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('SlotService', () => {
  let service: SlotService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SlotService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService,  useValue: mockRedis },
      ],
    }).compile();
    service = module.get(SlotService);
    jest.clearAllMocks();
    mockRedis.publishGridUpdate.mockResolvedValue(undefined);
    mockRedis.getLiveSlots.mockResolvedValue(new Map());
  });

  // ── getGrid ─────────────────────────────────────────────────────────────────

  describe('getGrid', () => {
    it('throws NotFoundException for unknown raffle', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(null);
      await expect(service.getGrid('bad-id')).rejects.toThrow(NotFoundException);
    });

    it('returns all AVAILABLE cells when nothing is reserved', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ maxTickets: 5, status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([]);
      mockRedis.getLiveSlots.mockResolvedValue(new Map());
      const grid = await service.getGrid(RAFFLE);
      expect(grid).toHaveLength(5);
      expect(grid.every((c) => c.state === 'AVAILABLE')).toBe(true);
    });

    it('marks CONFIRMED slots correctly', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ maxTickets: 3, status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([
        { slotNumber: 2, state: 'CONFIRMED', buyerInitial: 'A', userId: USER_A, expiresAt: null },
      ]);
      mockRedis.getLiveSlots.mockResolvedValue(new Map());
      const grid = await service.getGrid(RAFFLE);
      expect(grid[1].state).toBe('CONFIRMED');
      expect(grid[1].buyerInitial).toBe('A');
    });

    it('marks own slot as MINE when requestingUserId matches', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ maxTickets: 3, status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([
        { slotNumber: 1, state: 'CONFIRMED', buyerInitial: 'A', userId: USER_A, expiresAt: null },
      ]);
      mockRedis.getLiveSlots.mockResolvedValue(new Map());
      const grid = await service.getGrid(RAFFLE, USER_A);
      expect(grid[0].state).toBe('MINE');
      expect(grid[0].isOwn).toBe(true);
    });

    it('shows RESERVED state from Redis live slots', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ maxTickets: 3, status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([]);
      mockRedis.getLiveSlots.mockResolvedValue(new Map([[2, USER_B]]));
      const grid = await service.getGrid(RAFFLE, USER_A);
      expect(grid[1].state).toBe('RESERVED');
      expect(grid[1].isOwn).toBe(false);
    });

    it('shows MINE from Redis when caller owns the live slot', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ maxTickets: 3, status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([]);
      mockRedis.getLiveSlots.mockResolvedValue(new Map([[2, USER_A]]));
      const grid = await service.getGrid(RAFFLE, USER_A);
      expect(grid[1].state).toBe('MINE');
      expect(grid[1].isOwn).toBe(true);
    });
  });

  // ── reserve ─────────────────────────────────────────────────────────────────

  describe('reserve', () => {
    it('throws NotFoundException for unknown raffle', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(null);
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when raffle is not ACTIVE', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue({ status: 'DRAFT', maxTickets: 100 });
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for out-of-range slot', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      mockPrisma.slotReservation.findFirst.mockResolvedValue(null);
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 999 }, USER_A))
        .rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException when user already holds a reservation', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      mockPrisma.slotReservation.findFirst.mockResolvedValue({ id: 'existing' });
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 5 }, USER_A))
        .rejects.toThrow(ConflictException);
    });

    it('throws ConflictException when Redis slot is taken by another user', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      mockPrisma.slotReservation.findFirst.mockResolvedValue(null);
      mockRedis.claimSlot.mockResolvedValue(0); // taken
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 5 }, USER_A))
        .rejects.toThrow(ConflictException);
    });

    it('successfully reserves a slot and returns expiresAt', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      mockPrisma.slotReservation.findFirst.mockResolvedValue(null);
      mockRedis.claimSlot.mockResolvedValue(1); // claimed
      mockPrisma.user.findUnique.mockResolvedValue({ name: 'Alice' });
      const fakeRow = { id: 'r1', raffleId: RAFFLE, slotNumber: 5, userId: USER_A, state: 'RESERVED', buyerInitial: 'A', expiresAt: new Date() };
      mockPrisma.slotReservation.upsert.mockResolvedValue(fakeRow);

      const result = await service.reserve({ raffleId: RAFFLE, slotNumber: 5 }, USER_A);
      expect(result.expiresAt).toBeDefined();
      expect(mockRedis.claimSlot).toHaveBeenCalledWith(RAFFLE, 5, USER_A, RESERVATION_TTL_SECONDS);
      expect(mockRedis.publishGridUpdate).toHaveBeenCalledWith(RAFFLE, expect.objectContaining({ event: 'RESERVED' }));
    });

    // ── Simultaneous reservation attempts ─────────────────────────────────────

    it('CONCURRENCY: only one of two simultaneous claims succeeds', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      mockPrisma.slotReservation.findFirst.mockResolvedValue(null);
      mockPrisma.user.findUnique.mockResolvedValue({ name: 'Alice' });
      const fakeRow = { id: 'r1', raffleId: RAFFLE, slotNumber: 7, userId: USER_A, state: 'RESERVED', buyerInitial: 'A', expiresAt: new Date() };
      mockPrisma.slotReservation.upsert.mockResolvedValue(fakeRow);

      // First call wins (Redis returns 1), second call loses (Redis returns 0)
      mockRedis.claimSlot
        .mockResolvedValueOnce(1)  // USER_A wins
        .mockResolvedValueOnce(0); // USER_B loses

      const [resultA, resultB] = await Promise.allSettled([
        service.reserve({ raffleId: RAFFLE, slotNumber: 7 }, USER_A),
        service.reserve({ raffleId: RAFFLE, slotNumber: 7 }, USER_B),
      ]);

      expect(resultA.status).toBe('fulfilled');
      expect(resultB.status).toBe('rejected');
      expect((resultB as PromiseRejectedResult).reason).toBeInstanceOf(ConflictException);
    });

    it('CONCURRENCY: duplicate allocation prevented — same slot cannot be reserved twice', async () => {
      mockPrisma.raffle.findUnique.mockResolvedValue(ACTIVE_RAFFLE);
      // First call: no existing reservation
      // Second call: existing reservation found
      mockPrisma.slotReservation.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'existing' });
      mockRedis.claimSlot.mockResolvedValue(1);
      mockPrisma.user.findUnique.mockResolvedValue({ name: 'Alice' });
      mockPrisma.slotReservation.upsert.mockResolvedValue({ id: 'r1' });

      await service.reserve({ raffleId: RAFFLE, slotNumber: 3 }, USER_A);
      await expect(service.reserve({ raffleId: RAFFLE, slotNumber: 3 }, USER_A))
        .rejects.toThrow(ConflictException);
    });
  });

  // ── confirm ─────────────────────────────────────────────────────────────────

  describe('confirm', () => {
    it('throws NotFoundException when reservation does not exist', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue(null);
      await expect(service.confirm({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user does not own the reservation', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue({
        id: 'r1', userId: USER_B, state: 'RESERVED', expiresAt: new Date(Date.now() + 60000),
      });
      await expect(service.confirm({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when reservation has expired', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue({
        id: 'r1', userId: USER_A, state: 'RESERVED', expiresAt: new Date(Date.now() - 1000),
      });
      await expect(service.confirm({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException when slot already confirmed', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue({
        id: 'r1', userId: USER_A, state: 'CONFIRMED', expiresAt: new Date(Date.now() + 60000),
      });
      await expect(service.confirm({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(ConflictException);
    });

    it('successfully confirms a valid reservation', async () => {
      const row = { id: 'r1', userId: USER_A, state: 'RESERVED', expiresAt: new Date(Date.now() + 60000), buyerInitial: 'A', raffleId: RAFFLE, slotNumber: 5 };
      mockPrisma.slotReservation.findUnique.mockResolvedValue(row);
      mockRedis.extendSlot.mockResolvedValue(1);
      mockPrisma.slotReservation.update.mockResolvedValue({ ...row, state: 'CONFIRMED' });

      const result = await service.confirm({ raffleId: RAFFLE, slotNumber: 5 }, USER_A) as { state: string };
      expect(result.state).toBe('CONFIRMED');
      expect(mockRedis.extendSlot).toHaveBeenCalledWith(RAFFLE, 5, USER_A, 86400);
      expect(mockRedis.publishGridUpdate).toHaveBeenCalledWith(RAFFLE, expect.objectContaining({ event: 'CONFIRMED' }));
    });
  });

  // ── release ─────────────────────────────────────────────────────────────────

  describe('release', () => {
    it('throws NotFoundException when reservation does not exist', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue(null);
      await expect(service.release({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException for unauthorized release attempt', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue({ id: 'r1', userId: USER_B, state: 'RESERVED' });
      await expect(service.release({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when trying to release a CONFIRMED slot', async () => {
      mockPrisma.slotReservation.findUnique.mockResolvedValue({ id: 'r1', userId: USER_A, state: 'CONFIRMED' });
      await expect(service.release({ raffleId: RAFFLE, slotNumber: 1 }, USER_A))
        .rejects.toThrow(BadRequestException);
    });

    it('successfully releases a RESERVED slot', async () => {
      const row = { id: 'r1', userId: USER_A, state: 'RESERVED', raffleId: RAFFLE, slotNumber: 4 };
      mockPrisma.slotReservation.findUnique.mockResolvedValue(row);
      mockRedis.releaseSlot.mockResolvedValue(1);
      mockPrisma.slotReservation.update.mockResolvedValue({ ...row, state: 'EXPIRED' });

      const result = await service.release({ raffleId: RAFFLE, slotNumber: 4 }, USER_A);
      expect(result.message).toBe('Slot released');
      expect(mockRedis.releaseSlot).toHaveBeenCalledWith(RAFFLE, 4, USER_A);
    });
  });

  // ── sweepExpired ─────────────────────────────────────────────────────────────

  describe('sweepExpired', () => {
    it('marks expired reservations and releases Redis keys', async () => {
      const expired = [
        { id: 'r1', raffleId: RAFFLE, slotNumber: 2, userId: USER_A },
        { id: 'r2', raffleId: RAFFLE, slotNumber: 8, userId: USER_B },
      ];
      mockPrisma.slotReservation.findMany.mockResolvedValue(expired);
      mockRedis.releaseSlot.mockResolvedValue(1);
      mockPrisma.slotReservation.updateMany.mockResolvedValue({ count: 2 });

      await service.sweepExpired();

      expect(mockRedis.releaseSlot).toHaveBeenCalledTimes(2);
      expect(mockRedis.publishGridUpdate).toHaveBeenCalledTimes(2);
      expect(mockPrisma.slotReservation.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ state: 'EXPIRED' }) }),
      );
    });

    it('does nothing when no expired reservations exist', async () => {
      mockPrisma.slotReservation.findMany.mockResolvedValue([]);
      await service.sweepExpired();
      expect(mockRedis.releaseSlot).not.toHaveBeenCalled();
      expect(mockPrisma.slotReservation.updateMany).not.toHaveBeenCalled();
    });
  });
});
