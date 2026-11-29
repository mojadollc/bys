import {
  Injectable, NotFoundException, BadRequestException,
  ForbiddenException, Logger, Inject,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';
import { NotificationService } from '../notification/notification.service';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payment/payment-provider.interface';
import { FraudService } from '../admin/fraud.service';
import { CreateOrderDto, RefundOrderDto } from './order.dto';

const IDEMPOTENCY_TTL = 86400; // 24 h — Redis key for idempotency dedup

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private notifications: NotificationService,
    private fraud: FraudService,
    @Inject(PAYMENT_PROVIDER) private payment: PaymentProvider,
  ) {}

  // ── Create order from confirmed slot reservation ─────────────────────────────

  async createOrder(dto: CreateOrderDto, userId: string) {
    // Idempotency: if this key was already processed, return the existing order
    const idempKey = `idempotency:order:${dto.idempotencyKey}`;
    const existing = await this.redis.client.get(idempKey);
    if (existing) {
      const order = await this.prisma.order.findUnique({ where: { id: existing }, include: { paymentAttempts: true } });
      if (order) return order;
    }

    // Validate reservation exists and belongs to user
    const reservation = await this.prisma.slotReservation.findUnique({
      where: { raffleId_slotNumber: { raffleId: dto.raffleId, slotNumber: dto.slotNumber } },
    });
    if (!reservation) throw new NotFoundException('Slot reservation not found');
    if (reservation.userId !== userId) throw new ForbiddenException('You do not own this reservation');
    if (reservation.state !== 'RESERVED' && reservation.state !== 'CONFIRMED')
      throw new BadRequestException('Reservation is not in a payable state');
    if (reservation.state === 'RESERVED' && reservation.expiresAt < new Date())
      throw new BadRequestException('Reservation has expired');

    // Prevent duplicate order for same slot
    const dupOrder = await this.prisma.order.findFirst({
      where: { raffleId: dto.raffleId, slotNumber: dto.slotNumber, status: { in: ['PENDING', 'PAID'] } },
    });
    if (dupOrder) {
      // Return existing order instead of throwing — idempotent behaviour
      return this.prisma.order.findUnique({
        where: { id: dupOrder.id },
        include: { paymentAttempts: true },
      });
    }

    const raffle = await this.prisma.raffle.findUnique({
      where: { id: dto.raffleId },
      select: { ticketPrice: true, title: true },
    });
    if (!raffle) throw new NotFoundException('Raffle not found');

    const amountCents = Math.round(Number(raffle.ticketPrice) * 100);

    // Create order + first payment attempt in a transaction
    const order = await this.prisma.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          userId,
          raffleId: dto.raffleId,
          slotNumber: dto.slotNumber,
          amountCents,
          idempotencyKey: dto.idempotencyKey,
          status: 'PENDING',
        },
      });
      await tx.paymentAttempt.create({
        data: { orderId: o.id, amountCents, status: 'PENDING' },
      });
      return o;
    });

    // Store idempotency key → orderId in Redis
    await this.redis.client.set(idempKey, order.id, 'EX', IDEMPOTENCY_TTL);

    // Charge via payment provider
    const charge = await this.payment.charge(order.id, amountCents, order.currency, dto.idempotencyKey);

    if (charge.status === 'SUCCEEDED') {
      await this.handlePaymentSuccess(order.id, charge.providerRef, amountCents, null);
    } else {
      await this.handlePaymentFailure(order.id, charge.failureReason ?? 'Provider declined');
    }

    return this.prisma.order.findUnique({
      where: { id: order.id },
      include: { paymentAttempts: true },
    });
  }

  // ── Webhook handler (called by controller after signature verification) ──────

  async handleWebhook(orderId: string, status: 'SUCCEEDED' | 'FAILED', providerRef: string, amountCents: number) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      this.logger.warn(`Webhook for unknown orderId=${orderId}`);
      return;
    }
    if (order.status === 'PAID' || order.status === 'REFUNDED') {
      this.logger.log(`Webhook ignored — order ${orderId} already in terminal state ${order.status}`);
      return;
    }

    if (status === 'SUCCEEDED') {
      await this.handlePaymentSuccess(orderId, providerRef, amountCents, null);
    } else {
      await this.handlePaymentFailure(orderId, 'Webhook: payment failed');
    }
  }

  // ── Get order by id (ownership enforced) ─────────────────────────────────────

  async getOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { paymentAttempts: true, refunds: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    return order;
  }

  // ── Customer order history ────────────────────────────────────────────────────

  getMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        raffle: { select: { id: true, title: true, status: true, drawDate: true, prizeDescription: true } },
        paymentAttempts: { orderBy: { createdAt: 'desc' }, take: 1 },
        refunds: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Refund ────────────────────────────────────────────────────────────────────

  async refundOrder(dto: RefundOrderDto, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { paymentAttempts: { where: { status: 'SUCCEEDED' }, orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    if (order.status !== 'PAID') throw new BadRequestException('Only PAID orders can be refunded');

    const successfulAttempt = order.paymentAttempts[0];
    if (!successfulAttempt?.providerRef) throw new BadRequestException('No successful payment attempt found');

    const reason = dto.reason ?? 'Customer requested refund';
    const refundResult = await this.payment.refund(successfulAttempt.providerRef, order.amountCents, reason);

    const refund = await this.prisma.$transaction(async (tx) => {
      const r = await tx.refund.create({
        data: {
          orderId: order.id,
          amountCents: order.amountCents,
          reason,
          status: refundResult.status,
          providerRef: refundResult.providerRef,
          processedAt: refundResult.status === 'SUCCEEDED' ? new Date() : null,
        },
      });
      if (refundResult.status === 'SUCCEEDED') {
        await tx.order.update({ where: { id: order.id }, data: { status: 'REFUNDED' } });
        // Release the slot back to available
        await tx.slotReservation.updateMany({
          where: { raffleId: order.raffleId, slotNumber: order.slotNumber },
          data: { state: 'EXPIRED', releasedAt: new Date() },
        });
      }
      return r;
    });

    if (refundResult.status === 'SUCCEEDED') {
      await this.redis.releaseSlot(order.raffleId, order.slotNumber, userId);
      await this.redis.publishGridUpdate(order.raffleId, { event: 'RELEASED', slotNumber: order.slotNumber });
      await this.notifications.createForUser(
        userId, 'SYSTEM', 'Refund Processed',
        `Your refund of $${(order.amountCents / 100).toFixed(2)} has been processed.`,
      );
    }

    return refund;
  }

  // ── Reconciliation cron (every 5 min) ─────────────────────────────────────────

  @Cron(CronExpression.EVERY_5_MINUTES)
  async reconcilePendingOrders(): Promise<void> {
    // Find orders stuck in PENDING for > 10 minutes (provider never responded)
    const staleAt = new Date(Date.now() - 10 * 60 * 1000);
    const stale = await this.prisma.order.findMany({
      where: { status: 'PENDING', createdAt: { lt: staleAt } },
      select: { id: true },
    });
    if (!stale.length) return;

    await this.prisma.order.updateMany({
      where: { id: { in: stale.map((o) => o.id) } },
      data: { status: 'FAILED', cancelledAt: new Date() },
    });
    this.logger.warn(`Reconciliation: marked ${stale.length} stale PENDING order(s) as FAILED`);
  }

  // ── Internal helpers ──────────────────────────────────────────────────────────

  private async handlePaymentSuccess(
    orderId: string,
    providerRef: string,
    amountCents: number,
    rawWebhook: object | null,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { userId: true, raffleId: true, slotNumber: true, amountCents: true },
    });
    if (!order) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'PAID', providerOrderId: providerRef, paidAt: new Date() },
      });
      await tx.paymentAttempt.updateMany({
        where: { orderId, status: 'PENDING' },
        data: { status: 'SUCCEEDED', providerRef, rawWebhook: rawWebhook ?? undefined },
      });
      // Confirm only the specific slot reservation for this order
      await tx.slotReservation.updateMany({
        where: { raffleId: order.raffleId, slotNumber: order.slotNumber, userId: order.userId },
        data: { state: 'CONFIRMED', confirmedAt: new Date() },
      });
    });

    await this.redis.extendSlot(order.raffleId, order.slotNumber, order.userId, 86400);
    await this.redis.publishGridUpdate(order.raffleId, { event: 'CONFIRMED', slotNumber: order.slotNumber });
    await this.notifications.createForUser(
      order.userId, 'TICKET_PURCHASED', 'Payment Confirmed',
      `Your slot #${order.slotNumber} has been confirmed. Amount: ₱${(order.amountCents / 100).toFixed(2)}.`,
    );
    this.fraud.checkVelocity(order.userId, orderId).catch(() => {});
  }

  private async handlePaymentFailure(orderId: string, reason: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: orderId }, data: { status: 'FAILED', cancelledAt: new Date() } });
      await tx.paymentAttempt.updateMany({
        where: { orderId, status: 'PENDING' },
        data: { status: 'FAILED', failureReason: reason },
      });
    });
    this.logger.warn(`Payment failed for order ${orderId}: ${reason}`);
  }
}
