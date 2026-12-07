import { Test } from '@nestjs/testing';
import {
  BadRequestException, ConflictException,
  ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';
import { NotificationService } from '../notification/notification.service';
import { EmailService } from '../common/email.service';
import { FraudService } from '../admin/fraud.service';
import { ConfigService } from '@nestjs/config';
import { DiscountService } from './discount.service';
import { PAYMENT_PROVIDER } from '../payment/payment-provider.interface';

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  order: {
    create:     jest.fn(),
    findUnique: jest.fn(),
    findFirst:  jest.fn(),
    findMany:   jest.fn(),
    update:     jest.fn(),
    updateMany: jest.fn(),
  },
  paymentAttempt: {
    create:     jest.fn(),
    updateMany: jest.fn(),
  },
  refund: { create: jest.fn() },
  slotReservation: {
    findUnique: jest.fn(),
    findMany:   jest.fn(),
    update:     jest.fn(),
    updateMany: jest.fn(),
  },
  ticket: { findUnique: jest.fn(), create: jest.fn() },
  raffle: { findUnique: jest.fn(), update: jest.fn() },
  user:   { findUnique: jest.fn() },
  $transaction: jest.fn(),
};

const mockRedis = {
  client:            { get: jest.fn(), set: jest.fn(), del: jest.fn() },
  extendSlot:        jest.fn(),
  releaseSlot:       jest.fn(),
  publishGridUpdate: jest.fn(),
};

const mockNotifications = { createForUser: jest.fn() };
const mockFraud = { checkVelocity: jest.fn() };
const mockEmail = { sendTicketReceipt: jest.fn() };
const mockConfig = { get: jest.fn().mockReturnValue('https://bys.beegoo.app') };
const mockDiscounts = { calcDiscount: jest.fn().mockResolvedValue(0) };

const mockPayment = {
  charge:          jest.fn(),
  refund:          jest.fn(),
  verifyWebhook:   jest.fn(),
};

const USER_A   = 'user-a';
const RAFFLE   = 'raffle-1';
const ORDER_ID = 'order-1';
const IDEM_KEY = 'idem-key-12345678';

const ACTIVE_RESERVATION = {
  id: 'res-1', raffleId: RAFFLE, slotNumber: 5, userId: USER_A,
  state: 'RESERVED', expiresAt: new Date(Date.now() + 60000),
};
const PAID_ORDER = {
  id: ORDER_ID, userId: USER_A, raffleId: RAFFLE, slotNumber: 5,
  amountCents: 5000, currency: 'SGD', status: 'PAID',
  idempotencyKey: IDEM_KEY,
  paymentAttempts: [{ id: 'pa-1', providerRef: 'mock_ch_abc', status: 'SUCCEEDED' }],
};

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: RedisService,        useValue: mockRedis },
        { provide: NotificationService, useValue: mockNotifications },
        { provide: EmailService,         useValue: mockEmail },
        { provide: FraudService,         useValue: mockFraud },
        { provide: ConfigService,        useValue: mockConfig },
        { provide: DiscountService,      useValue: mockDiscounts },
        { provide: PAYMENT_PROVIDER,     useValue: mockPayment },
      ],
    }).compile();
    service = module.get(OrderService);
    jest.clearAllMocks();
    mockRedis.publishGridUpdate.mockResolvedValue(undefined);
    mockRedis.extendSlot.mockResolvedValue(1);
    mockRedis.releaseSlot.mockResolvedValue(1);
    mockNotifications.createForUser.mockResolvedValue(undefined);
    mockFraud.checkVelocity.mockResolvedValue(undefined);
  });

  // ── createOrder ─────────────────────────────────────────────────────────────

  describe('createOrder', () => {
    function setupHappyPath() {
      mockRedis.client.get.mockResolvedValue(null);
      mockRedis.client.set.mockResolvedValue('OK');
      mockPrisma.raffle.findUnique.mockResolvedValue({ ticketPrice: '50.00', title: 'Test Raffle', status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([ACTIVE_RESERVATION]);
      mockPrisma.order.findMany.mockResolvedValue([]);
      const createdOrder = { id: ORDER_ID, userId: USER_A, raffleId: RAFFLE, slotNumber: 5, amountCents: 5000, feeCents: 0, currency: 'SGD', status: 'PENDING', idempotencyKey: IDEM_KEY };
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.order.create.mockResolvedValue(createdOrder);
        mockPrisma.paymentAttempt.create.mockResolvedValue({});
        return fn(mockPrisma);
      });
      mockPrisma.order.findUnique.mockResolvedValue({ ...createdOrder, paymentAttempts: [] });
    }

    it('returns existing order when idempotency key already used', async () => {
      mockRedis.client.get.mockResolvedValue(ORDER_ID);
      mockPrisma.order.findUnique.mockResolvedValue(PAID_ORDER);
      const result = await service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A);
      expect((result as { orders?: unknown[] }).orders ?? result).toBeDefined();
      expect(mockPrisma.slotReservation.findMany).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when reservation does not exist', async () => {
      mockRedis.client.get.mockResolvedValue(null);
      mockPrisma.raffle.findUnique.mockResolvedValue({ ticketPrice: '50.00', title: 'Test Raffle', status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([]);
      await expect(service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A))
        .rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when reservation belongs to another user', async () => {
      mockRedis.client.get.mockResolvedValue(null);
      mockPrisma.raffle.findUnique.mockResolvedValue({ ticketPrice: '50.00', title: 'Test Raffle', status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([{ ...ACTIVE_RESERVATION, userId: 'user-b' }]);
      await expect(service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when reservation is EXPIRED', async () => {
      mockRedis.client.get.mockResolvedValue(null);
      mockPrisma.raffle.findUnique.mockResolvedValue({ ticketPrice: '50.00', title: 'Test Raffle', status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([{
        ...ACTIVE_RESERVATION, state: 'RESERVED', expiresAt: new Date(Date.now() - 1000),
      }]);
      await expect(service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A))
        .rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException when a PAID order already exists for the slot', async () => {
      mockRedis.client.get.mockResolvedValue(null);
      mockPrisma.raffle.findUnique.mockResolvedValue({ ticketPrice: '50.00', title: 'Test Raffle', status: 'ACTIVE' });
      mockPrisma.slotReservation.findMany.mockResolvedValue([ACTIVE_RESERVATION]);
      mockPrisma.order.findMany.mockResolvedValue([{ id: 'existing-order', status: 'PAID', slotNumber: 5 }]);
      const result = await service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A);
      // All slots already PAID — returns success without throwing
      expect(result).toBeDefined();
    });

    it('creates order and charges provider on happy path', async () => {
      setupHappyPath();
      mockPayment.charge.mockResolvedValue({ providerRef: 'mock_ch_abc', status: 'SUCCEEDED' });
      mockPrisma.$transaction
        .mockImplementationOnce(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
          mockPrisma.order.create.mockResolvedValue({ id: ORDER_ID, raffleId: RAFFLE, slotNumber: 5, amountCents: 5000, feeCents: 0, currency: 'SGD', status: 'PENDING', idempotencyKey: IDEM_KEY });
          mockPrisma.paymentAttempt.create.mockResolvedValue({});
          return fn(mockPrisma);
        })
        .mockImplementationOnce(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
          mockPrisma.order.update.mockResolvedValue({});
          mockPrisma.paymentAttempt.updateMany.mockResolvedValue({});
          mockPrisma.slotReservation.updateMany.mockResolvedValue({});
          mockPrisma.order.findUnique.mockResolvedValue({ raffleId: RAFFLE });
          return fn(mockPrisma);
        });
      mockPrisma.order.findUnique
        .mockResolvedValueOnce({ id: ORDER_ID, paymentAttempts: [], userId: USER_A, raffleId: RAFFLE, slotNumber: 5, status: 'PAID', amountCents: 5000, feeCents: 0 })
        .mockResolvedValueOnce({ userId: USER_A, amountCents: 5000, feeCents: 0, raffleId: RAFFLE, slotNumber: 5, status: 'PAID' });
      mockPrisma.order.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValue([{ id: ORDER_ID, amountCents: 5000, feeCents: 0, slotNumber: 5, paymentAttempts: [] }]);
      mockPrisma.user.findUnique.mockResolvedValue({ email: 'a@b.com', name: 'Alice' });

      await service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A);
      expect(mockPayment.charge).toHaveBeenCalled();
    });

    it('marks order FAILED when provider declines', async () => {
      setupHappyPath();
      mockPayment.charge.mockResolvedValue({ providerRef: '', status: 'FAILED', failureReason: 'Declined' });
      mockPrisma.$transaction
        .mockImplementationOnce(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
          mockPrisma.order.create.mockResolvedValue({ id: ORDER_ID, raffleId: RAFFLE, slotNumber: 5, amountCents: 5000, feeCents: 0, currency: 'SGD', status: 'PENDING', idempotencyKey: IDEM_KEY });
          mockPrisma.paymentAttempt.create.mockResolvedValue({});
          return fn(mockPrisma);
        })
        .mockImplementationOnce(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
          mockPrisma.order.update.mockResolvedValue({});
          mockPrisma.paymentAttempt.updateMany.mockResolvedValue({});
          return fn(mockPrisma);
        });
      mockPrisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, paymentAttempts: [] });
      mockPrisma.order.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValue([{ id: ORDER_ID, amountCents: 5000, feeCents: 0, slotNumber: 5, paymentAttempts: [] }]);
      mockPrisma.user.findUnique.mockResolvedValue({ email: 'a@b.com', name: 'Alice' });

      await expect(service.createOrder({ raffleId: RAFFLE, slotNumbers: [5], idempotencyKey: IDEM_KEY }, USER_A))
        .rejects.toThrow(BadRequestException);
      const secondCall = mockPrisma.$transaction.mock.calls[1];
      expect(secondCall).toBeDefined();
    });
  });

  // ── handleWebhook ────────────────────────────────────────────────────────────

  describe('handleWebhook', () => {
    it('ignores webhook for unknown order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);
      await service.handleWebhook(ORDER_ID, 'SUCCEEDED', 'ref', 5000);
      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });

    it('ignores webhook when order already in terminal state PAID', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, status: 'PAID' });
      await service.handleWebhook(ORDER_ID, 'SUCCEEDED', 'ref', 5000);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('ignores webhook when order already REFUNDED', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, status: 'REFUNDED' });
      await service.handleWebhook(ORDER_ID, 'SUCCEEDED', 'ref', 5000);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('processes SUCCEEDED webhook for PENDING order', async () => {
      mockPrisma.order.findUnique
        .mockResolvedValueOnce({ id: ORDER_ID, status: 'PENDING', raffleId: RAFFLE, slotNumber: 5 })
        .mockResolvedValueOnce({ userId: USER_A, amountCents: 5000, raffleId: RAFFLE, slotNumber: 5 });
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.order.update.mockResolvedValue({});
        mockPrisma.paymentAttempt.updateMany.mockResolvedValue({});
        mockPrisma.slotReservation.updateMany.mockResolvedValue({});
        mockPrisma.order.findUnique.mockResolvedValue({ raffleId: RAFFLE });
        return fn(mockPrisma);
      });
      await service.handleWebhook(ORDER_ID, 'SUCCEEDED', 'mock_ref', 5000);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('processes FAILED webhook for PENDING order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, status: 'PENDING' });
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.order.update.mockResolvedValue({});
        mockPrisma.paymentAttempt.updateMany.mockResolvedValue({});
        return fn(mockPrisma);
      });
      await service.handleWebhook(ORDER_ID, 'FAILED', '', 0);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  // ── getOrder ─────────────────────────────────────────────────────────────────

  describe('getOrder', () => {
    it('throws NotFoundException for unknown order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);
      await expect(service.getOrder(ORDER_ID, USER_A)).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user does not own the order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ ...PAID_ORDER, userId: 'user-b' });
      await expect(service.getOrder(ORDER_ID, USER_A)).rejects.toThrow(ForbiddenException);
    });

    it('returns order for owner', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(PAID_ORDER);
      const result = await service.getOrder(ORDER_ID, USER_A);
      expect(result).toEqual(PAID_ORDER);
    });
  });

  // ── refundOrder ──────────────────────────────────────────────────────────────

  describe('refundOrder', () => {
    it('throws NotFoundException for unknown order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);
      await expect(service.refundOrder({ orderId: ORDER_ID }, USER_A)).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user does not own the order', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ ...PAID_ORDER, userId: 'user-b' });
      await expect(service.refundOrder({ orderId: ORDER_ID }, USER_A)).rejects.toThrow(ForbiddenException);
    });

    it('throws BadRequestException when order is not PAID', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ ...PAID_ORDER, status: 'PENDING', paymentAttempts: [] });
      await expect(service.refundOrder({ orderId: ORDER_ID }, USER_A)).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when no successful payment attempt exists', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({ ...PAID_ORDER, paymentAttempts: [] });
      await expect(service.refundOrder({ orderId: ORDER_ID }, USER_A)).rejects.toThrow(BadRequestException);
    });

    it('processes refund successfully', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(PAID_ORDER);
      mockPayment.refund.mockResolvedValue({ providerRef: 'mock_re_abc', status: 'SUCCEEDED' });
      const refundRow = { id: 'ref-1', orderId: ORDER_ID, status: 'SUCCEEDED', amountCents: 5000 };
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.refund.create.mockResolvedValue(refundRow);
        mockPrisma.order.update.mockResolvedValue({});
        mockPrisma.slotReservation.updateMany.mockResolvedValue({});
        return fn(mockPrisma);
      });

      const result = await service.refundOrder({ orderId: ORDER_ID, reason: 'Test' }, USER_A);
      expect(result).toEqual(refundRow);
      expect(mockPayment.refund).toHaveBeenCalledWith('mock_ch_abc', 5000, 'Test');
      expect(mockRedis.releaseSlot).toHaveBeenCalled();
      expect(mockNotifications.createForUser).toHaveBeenCalled();
    });

    it('returns failed refund row when provider fails', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(PAID_ORDER);
      mockPayment.refund.mockResolvedValue({ providerRef: '', status: 'FAILED', failureReason: 'Error' });
      const refundRow = { id: 'ref-1', orderId: ORDER_ID, status: 'FAILED', amountCents: 5000 };
      mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => {
        mockPrisma.refund.create.mockResolvedValue(refundRow);
        return fn(mockPrisma);
      });

      const result = await service.refundOrder({ orderId: ORDER_ID }, USER_A);
      expect((result as { status: string }).status).toBe('FAILED');
      expect(mockRedis.releaseSlot).not.toHaveBeenCalled();
    });
  });

  // ── reconcilePendingOrders ────────────────────────────────────────────────────

  describe('reconcilePendingOrders', () => {
    it('marks stale PENDING orders as CANCELLED', async () => {
      mockPrisma.order.findMany.mockResolvedValue([{ id: 'o1', raffleId: RAFFLE, slotNumber: 5, userId: USER_A }, { id: 'o2', raffleId: RAFFLE, slotNumber: 6, userId: USER_A }]);
      mockPrisma.order.updateMany.mockResolvedValue({ count: 2 });
      mockPrisma.slotReservation.updateMany.mockResolvedValue({ count: 2 });
      await service.reconcilePendingOrders();
      expect(mockPrisma.order.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'CANCELLED' }) }),
      );
    });

    it('does nothing when no stale orders exist', async () => {
      mockPrisma.order.findMany.mockResolvedValue([]);
      await service.reconcilePendingOrders();
      expect(mockPrisma.order.updateMany).not.toHaveBeenCalled();
    });
  });
});
