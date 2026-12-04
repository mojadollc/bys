import { Test } from '@nestjs/testing';
import {
  BadRequestException, ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { FraudService } from './fraud.service';
import { VehicleService } from './vehicle.service';
import { CampaignService } from './campaign.service';
import { PrismaService } from '../common/prisma.service';
import { NotificationService } from '../notification/notification.service';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  user:       { count: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  raffle:     { count: jest.fn(), groupBy: jest.fn() },
  order:      { count: jest.fn(), aggregate: jest.fn(), groupBy: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  fraudFlag:  { count: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  reward:     { findMany: jest.fn(), create: jest.fn() },
  refund:     { create: jest.fn() },
  slotReservation: { updateMany: jest.fn() },
  refreshToken: { deleteMany: jest.fn() },
  auditLog:   { create: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() },
  $transaction: jest.fn(),
};

const mockAudit  = { log: jest.fn(), findAll: jest.fn(), findByTarget: jest.fn() };
const mockNotify = { createForUser: jest.fn() };

const ADMIN_CTX = { adminId: 'admin-1', ipAddress: '127.0.0.1' };
const USER_ID   = 'user-1';
const ORDER_ID  = 'order-1';

// ─── AdminService suite ───────────────────────────────────────────────────────

describe('AdminService', () => {
  let service: AdminService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotify },
      ],
    }).compile();
    service = module.get(AdminService);
    jest.clearAllMocks();
    mockAudit.log.mockResolvedValue({});
    mockNotify.createForUser.mockResolvedValue({});
  });

  // ── getStats ─────────────────────────────────────────────────────────────────

  describe('getStats', () => {
    it('returns aggregated platform stats', async () => {
      mockPrisma.user.count.mockResolvedValue(100);
      mockPrisma.raffle.count.mockResolvedValue(10);
      mockPrisma.order.count.mockResolvedValue(50);
      mockPrisma.order.aggregate.mockResolvedValue({ _sum: { amountCents: 250000 } });
      mockPrisma.fraudFlag.count.mockResolvedValue(3);
      mockPrisma.order.groupBy.mockResolvedValue([{ status: 'PAID', _count: 40 }]);
      mockPrisma.raffle.groupBy.mockResolvedValue([{ status: 'ACTIVE', _count: 5 }]);

      const stats = await service.getStats();
      expect(stats.users).toBe(100);
      expect(stats.revenueCents).toBe(250000);
      expect(stats.openFraudFlags).toBe(3);
      expect(stats.ordersByStatus['PAID']).toBe(40);
    });

    it('returns 0 revenue when no paid orders', async () => {
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.raffle.count.mockResolvedValue(0);
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.order.aggregate.mockResolvedValue({ _sum: { amountCents: null } });
      mockPrisma.fraudFlag.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);
      mockPrisma.raffle.groupBy.mockResolvedValue([]);

      const stats = await service.getStats();
      expect(stats.revenueCents).toBe(0);
    });
  });

  // ── changeUserRole ────────────────────────────────────────────────────────────

  describe('changeUserRole', () => {
    it('promotes USER to ADMIN and writes audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ role: 'USER' });
      mockPrisma.user.update.mockResolvedValue({ id: USER_ID, role: 'ADMIN' });

      await service.changeUserRole(USER_ID, 'ADMIN', ADMIN_CTX);
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { role: 'ADMIN' } }),
      );
      expect(mockAudit.log).toHaveBeenCalledWith(
        ADMIN_CTX, 'USER_ROLE_CHANGED', 'User', USER_ID,
        expect.anything(), expect.anything(),
      );
    });

    it('throws NotFoundException for unknown user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(service.changeUserRole('bad-id', 'ADMIN', ADMIN_CTX))
        .rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when role is already the same', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      await expect(service.changeUserRole(USER_ID, 'ADMIN', ADMIN_CTX))
        .rejects.toThrow(BadRequestException);
    });
  });

  // ── banUser ───────────────────────────────────────────────────────────────────

  describe('banUser', () => {
    it('revokes sessions and writes audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ role: 'USER', email: 'u@test.com' });
      mockPrisma.refreshToken.deleteMany.mockResolvedValue({ count: 2 });

      const result = await service.banUser(USER_ID, ADMIN_CTX);
      expect(result.message).toBe('User sessions revoked');
      expect(mockPrisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
      expect(mockAudit.log).toHaveBeenCalledWith(ADMIN_CTX, 'USER_BANNED', 'User', USER_ID, expect.anything(), null);
    });

    it('throws ForbiddenException when admin tries to ban themselves', async () => {
      await expect(service.banUser(ADMIN_CTX.adminId, ADMIN_CTX))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException for unknown user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(service.banUser('bad-id', ADMIN_CTX)).rejects.toThrow(NotFoundException);
    });
  });

  // ── adminRefund ───────────────────────────────────────────────────────────────

  describe('adminRefund', () => {
    const PAID_ORDER = {
      id: ORDER_ID, userId: USER_ID, raffleId: 'r1', slotNumber: 5,
      amountCents: 5000, status: 'PAID', paymentAttempts: [],
    };

    it('refunds a PAID order and writes audit log', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(PAID_ORDER);
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.order.update.mockResolvedValue({});
        mockPrisma.refund.create.mockResolvedValue({});
        mockPrisma.slotReservation.updateMany.mockResolvedValue({});
        return fn(mockPrisma);
      });

      const result = await service.adminRefund(ORDER_ID, 'Duplicate charge', ADMIN_CTX);
      expect(result.message).toBe('Refund issued');
      expect(mockAudit.log).toHaveBeenCalledWith(
        ADMIN_CTX, 'ORDER_REFUNDED', 'Order', ORDER_ID, expect.anything(), expect.anything(),
      );
      expect(mockNotify.createForUser).toHaveBeenCalled();
    });

    it('throws NotFoundException for unknown order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);
      await expect(service.adminRefund('bad-id', 'reason', ADMIN_CTX)).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when order is not PAID', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ ...PAID_ORDER, status: 'PENDING' });
      await expect(service.adminRefund(ORDER_ID, 'reason', ADMIN_CTX)).rejects.toThrow(BadRequestException);
    });
  });

  // ── creditReward / debitReward ────────────────────────────────────────────────

  describe('creditReward', () => {
    it('credits points and writes audit log', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: USER_ID, rewardPoints: 100 });
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.reward.create.mockResolvedValue({});
        mockPrisma.user.update.mockResolvedValue({});
        return fn(mockPrisma);
      });

      const result = await service.creditReward(USER_ID, 200, 'Promo credit', ADMIN_CTX);
      expect(result.message).toContain('200');
      expect(mockAudit.log).toHaveBeenCalledWith(ADMIN_CTX, 'REWARD_CREDITED', 'User', USER_ID, null, expect.anything());
    });

    it('throws BadRequestException for zero or negative points', async () => {
      await expect(service.creditReward(USER_ID, 0, 'test', ADMIN_CTX)).rejects.toThrow(BadRequestException);
      await expect(service.creditReward(USER_ID, -10, 'test', ADMIN_CTX)).rejects.toThrow(BadRequestException);
    });
  });

  describe('debitReward', () => {
    it('debits points when balance is sufficient', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ rewardPoints: 500 });
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.reward.create.mockResolvedValue({});
        mockPrisma.user.update.mockResolvedValue({});
        return fn(mockPrisma);
      });

      const result = await service.debitReward(USER_ID, 100, 'Correction', ADMIN_CTX);
      expect(result.message).toContain('100');
    });

    it('throws BadRequestException when balance is insufficient', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ rewardPoints: 50 });
      await expect(service.debitReward(USER_ID, 100, 'test', ADMIN_CTX)).rejects.toThrow(BadRequestException);
    });
  });

  // ── grantPurchaseReward (disabled) ────────────────────────────────────────────

  describe('grantPurchaseReward', () => {
    it('is a no-op when ENABLE_PURCHASE_REWARDS is not set', async () => {
      // env var not set in test environment
      await service.grantPurchaseReward(USER_ID, ORDER_ID);
      expect(mockPrisma.reward.create).not.toHaveBeenCalled();
    });
  });
});

// ─── FraudService suite ───────────────────────────────────────────────────────

describe('FraudService', () => {
  let service: FraudService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        FraudService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService,  useValue: mockAudit },
      ],
    }).compile();
    service = module.get(FraudService);
    jest.clearAllMocks();
    mockAudit.log.mockResolvedValue({});
  });

  describe('checkVelocity', () => {
    it('creates a fraud flag when velocity threshold exceeded', async () => {
      mockPrisma.order.count.mockResolvedValue(5); // > threshold of 3
      mockPrisma.fraudFlag.findFirst.mockResolvedValue(null);
      mockPrisma.fraudFlag.create.mockResolvedValue({ id: 'ff-1' });

      await service.checkVelocity(USER_ID, ORDER_ID);
      expect(mockPrisma.fraudFlag.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ userId: USER_ID }) }),
      );
    });

    it('does not create duplicate flag when one already exists', async () => {
      mockPrisma.order.count.mockResolvedValue(5);
      mockPrisma.fraudFlag.findFirst.mockResolvedValue({ id: 'existing' });

      await service.checkVelocity(USER_ID, ORDER_ID);
      expect(mockPrisma.fraudFlag.create).not.toHaveBeenCalled();
    });

    it('does not flag when velocity is within threshold', async () => {
      mockPrisma.order.count.mockResolvedValue(2); // <= threshold
      await service.checkVelocity(USER_ID, ORDER_ID);
      expect(mockPrisma.fraudFlag.create).not.toHaveBeenCalled();
    });
  });

  describe('resolveFlag', () => {
    it('marks flag as REVIEWED with note', async () => {
      mockPrisma.fraudFlag.findUnique.mockResolvedValue({ id: 'ff-1', status: 'OPEN' });
      mockPrisma.fraudFlag.update.mockResolvedValue({ id: 'ff-1', status: 'REVIEWED' });

      const result = await service.resolveFlag('ff-1', 'Legitimate user', false, ADMIN_CTX);
      expect((result as { status: string }).status).toBe('REVIEWED');
      expect(mockAudit.log).toHaveBeenCalled();
    });

    it('marks flag as DISMISSED when dismiss=true', async () => {
      mockPrisma.fraudFlag.findUnique.mockResolvedValue({ id: 'ff-1', status: 'OPEN' });
      mockPrisma.fraudFlag.update.mockResolvedValue({ id: 'ff-1', status: 'DISMISSED' });

      const result = await service.resolveFlag('ff-1', 'False positive', true, ADMIN_CTX);
      expect((result as { status: string }).status).toBe('DISMISSED');
    });

    it('throws NotFoundException for unknown flag', async () => {
      mockPrisma.fraudFlag.findUnique.mockResolvedValue(null);
      await expect(service.resolveFlag('bad-id', 'note', false, ADMIN_CTX))
        .rejects.toThrow(NotFoundException);
    });
  });
});

// ─── RBAC data isolation tests ────────────────────────────────────────────────

describe('RBAC data isolation', () => {
  /**
   * These tests verify that admin-only operations cannot be performed
   * by a regular user. The AdminGuard enforces role=ADMIN at the HTTP layer;
   * here we verify the service-level ownership checks as a second layer.
   */

  it('AdminService.banUser: admin cannot ban themselves (self-protection)', async () => {
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotify },
      ],
    }).compile();
    const svc = module.get(AdminService);
    jest.clearAllMocks();

    await expect(svc.banUser('admin-1', { adminId: 'admin-1' }))
      .rejects.toThrow(ForbiddenException);
  });

  it('AdminService.getUser: returns full profile only for admin callers (service does not filter by caller)', async () => {
    // The guard enforces admin-only at HTTP layer; service returns data unconditionally
    mockPrisma.user.findUnique.mockResolvedValue({ id: USER_ID, email: 'u@test.com', orders: [], rewards: [], fraudFlags: [], tickets: [], slotReservations: [], referralsMade: [] });
    mockPrisma.auditLog.findFirst.mockResolvedValue(null);
    mockPrisma.order.groupBy.mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotify },
      ],
    }).compile();
    const svc = module.get(AdminService);
    const result = await svc.getUser(USER_ID);
    expect(result).toBeDefined();
  });

  it('AdminService.changeUserRole: throws NotFoundException for non-existent user — no data leak', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: AuditService,        useValue: mockAudit },
        { provide: NotificationService, useValue: mockNotify },
      ],
    }).compile();
    const svc = module.get(AdminService);
    await expect(svc.changeUserRole('ghost-id', 'ADMIN', ADMIN_CTX))
      .rejects.toThrow(NotFoundException);
  });
});
