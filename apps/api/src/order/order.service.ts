import {
  Injectable, NotFoundException, BadRequestException,
  ForbiddenException, Logger, Inject,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';
import { NotificationService } from '../notification/notification.service';
import { EmailService } from '../common/email.service';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payment/payment-provider.interface';
import { FraudService } from '../admin/fraud.service';
import { FirebaseService } from '../common/firebase.service';
import { CreateOrderDto, RefundOrderDto } from './order.dto';
import { ConfigService } from '@nestjs/config';

import { DiscountService } from './discount.service';

const IDEMPOTENCY_TTL = 86400;

// HitPay PH default: 3.4% + ₱15 fixed per transaction
// Configurable via HITPAY_FEE_PERCENT (e.g. "3.4") and HITPAY_FEE_FIXED_CENTS (e.g. "1500")
function calcFee(subtotalCents: number, feePercent: number, feeFixedCents: number): number {
  return Math.round(subtotalCents * (feePercent / 100)) + feeFixedCents;
}

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);
  private readonly feePercent: number;
  private readonly feeFixedCents: number;

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private notifications: NotificationService,
    private email: EmailService,
    private fraud: FraudService,
    private firebase: FirebaseService,
    private config: ConfigService,
    private discounts: DiscountService,
    @Inject(PAYMENT_PROVIDER) private payment: PaymentProvider,
  ) {
    // Fee values are read at call time via getFeeValues() — not frozen at boot
    this.feePercent    = 0;
    this.feeFixedCents = 0;
  }

  private getFeeValues(): { feePercent: number; feeFixedCents: number } {
    const provider = process.env['PAYMENT_PROVIDER'] ?? 'mock';
    if (provider === 'hitpay') {
      return {
        feePercent:    parseFloat(process.env['HITPAY_FEE_PERCENT']    ?? '3.4'),
        feeFixedCents: parseInt(process.env['HITPAY_FEE_FIXED_CENTS']  ?? '1500', 10),
      };
    }
    if (provider === 'xendit') {
      return {
        feePercent:    parseFloat(process.env['XENDIT_FEE_PERCENT']    ?? '3.5'),
        feeFixedCents: parseInt(process.env['XENDIT_FEE_FIXED_CENTS']  ?? '1500', 10),
      };
    }
    if (provider === 'stripe') {
      return {
        feePercent:    parseFloat(process.env['STRIPE_FEE_PERCENT']    ?? '3.4'),
        feeFixedCents: parseInt(process.env['STRIPE_FEE_FIXED_CENTS']  ?? '1500', 10),
      };
    }
    return { feePercent: 0, feeFixedCents: 0 };
  }

  // ── Create batch order (multiple slots) ──────────────────────────────────────

  async createOrder(dto: CreateOrderDto, userId: string) {
    // Idempotency check
    const idempKey = `idempotency:order:${dto.idempotencyKey}`;
    const existingId = await this.redis.client.get(idempKey);
    if (existingId) {
      const order = await this.prisma.order.findUnique({ where: { id: existingId }, include: { paymentAttempts: true } });
      if (order) {
        if (order.status === 'PAID') return this.buildResponse([order]);
        if (order.status === 'PENDING') {
          // Re-issue payment URL for this pending order
          return this.reissuePaymentUrl([order], [], userId, dto.idempotencyKey);
        }
      }
    }

    const raffle = await this.prisma.raffle.findUnique({
      where: { id: dto.raffleId },
      select: { ticketPrice: true, title: true, status: true },
    });
    if (!raffle) throw new NotFoundException('Raffle not found');
    if (raffle.status !== 'ACTIVE') throw new BadRequestException('Raffle is not active');

    const ticketPriceCents = Math.round(Number(raffle.ticketPrice) * 100);
    const slotNumbers = [...new Set(dto.slotNumbers)]; // deduplicate

    // Validate all reservations exist and belong to user
    const reservations = await this.prisma.slotReservation.findMany({
      where: { raffleId: dto.raffleId, slotNumber: { in: slotNumbers } },
    });

    for (const slot of slotNumbers) {
      const res = reservations.find((r) => r.slotNumber === slot);
      if (!res) throw new NotFoundException(`Slot #${slot} reservation not found — reserve it first`);
      if (res.userId !== userId) throw new ForbiddenException(`You do not own slot #${slot}`);
      if (res.state !== 'RESERVED' && res.state !== 'CONFIRMED')
        throw new BadRequestException(`Slot #${slot} is not in a payable state`);
      if (res.state === 'RESERVED' && res.expiresAt < new Date()) {
        // Release it immediately so it's available to others
        await this.redis.releaseSlot(dto.raffleId, slot, userId);
        await this.redis.publishGridUpdate(dto.raffleId, { event: 'EXPIRED', slotNumber: slot });
        await this.prisma.slotReservation.update({
          where: { id: res.id },
          data: { state: 'EXPIRED', releasedAt: new Date() },
        });
        throw new BadRequestException(`Slot #${slot} reservation expired — please re-select it`);
      }
    }

    // Skip slots that already have a PENDING/PAID order
    const existingOrders = await this.prisma.order.findMany({
      where: { raffleId: dto.raffleId, slotNumber: { in: slotNumbers }, status: { in: ['PENDING', 'PAID'] } },
    });
    const alreadyOrdered = new Set(existingOrders.map((o) => o.slotNumber));
    const newSlots = slotNumbers.filter((s) => !alreadyOrdered.has(s));

    // If all slots already have PAID orders, return success (already paid)
    const paidOrders    = existingOrders.filter((o) => o.status === 'PAID');
    const pendingOrders = existingOrders.filter((o) => o.status === 'PENDING');

    if (!newSlots.length) {
      // All slots already ordered
      if (paidOrders.length === existingOrders.length) {
        // All paid — return success with no paymentUrl
        return this.buildResponse(existingOrders);
      }
      // Some/all still PENDING — re-issue payment URL for the pending ones
      return this.reissuePaymentUrl(pendingOrders, paidOrders, userId, dto.idempotencyKey);
    }

    const { feePercent, feeFixedCents } = this.getFeeValues();
    const subtotalCents  = ticketPriceCents * newSlots.length;
    const discountCents  = await this.discounts.calcDiscount(dto.raffleId, newSlots.length, subtotalCents);
    const discountedSub  = subtotalCents - discountCents;
    // Fixed fee is charged once per transaction, not per slot
    const feeCents       = calcFee(discountedSub, feePercent, newSlots.length > 0 ? feeFixedCents : 0);
    const grandTotal     = discountedSub + feeCents;

    // Guard: if grand total is below ₱1 (100 cents) after discount, reject early
    if (grandTotal < 100) {
      throw new BadRequestException(
        'Payment could not be initiated — total amount after discount is below the minimum charge. Please contact support.',
      );
    }

    // Create one order per slot in a transaction (each slot = one ticket)
    let orders: { id: string; amountCents: number; feeCents: number; slotNumber: number; [key: string]: unknown }[];
    try {
      orders = await this.prisma.$transaction(async (tx) => {
        const created = [];
        for (let i = 0; i < newSlots.length; i++) {
          const slot = newSlots[i];
          const slotDiscount = i === newSlots.length - 1
            ? discountCents - Math.round((discountCents / newSlots.length) * i)
            : Math.round(discountCents / newSlots.length);
          const slotAmount = Math.max(0, ticketPriceCents - slotDiscount);
          const slotFee = i === newSlots.length - 1 ? feeCents : 0;

          const o = await tx.order.create({
            data: {
              userId,
              raffleId: dto.raffleId,
              slotNumber: slot,
              amountCents: slotAmount,
              feePercent,
              feeCents: slotFee,
              idempotencyKey: `${dto.idempotencyKey}-${slot}`,
              status: 'PENDING',
            },
          });
          await tx.paymentAttempt.create({
            data: { orderId: o.id, amountCents: slotAmount + slotFee, status: 'PENDING' },
          });
          created.push(o);
        }
        return created;
      });
    } catch (e: unknown) {
      // Prisma P2002 = unique constraint violation on idempotencyKey
      if ((e as { code?: string })?.code === 'P2002') {
        throw new BadRequestException('A duplicate order was detected. Please refresh and try again.');
      }
      throw e;
    }

    // Store idempotency → first orderId
    await this.redis.client.set(idempKey, orders[0].id, 'EX', IDEMPOTENCY_TTL);

    // Store idempotencyKey → comma-joined orderIds so the webhook can resolve them
    // (external_id / reference_number = idempotencyKey, not the raw order IDs)
    const orderIdsKey = `payment:ref:${dto.idempotencyKey}`;
    await this.redis.client.set(orderIdsKey, orders.map((o) => o.id).join(','), 'EX', IDEMPOTENCY_TTL);

    // Charge total via payment provider (single charge for all slots)
    // Fetch user email for HitPay payment request
    const orderUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    });

    const charge = await this.payment.charge(
      orders.map((o) => o.id).join(','),
      grandTotal,
      'PHP',
      dto.idempotencyKey,
      orderUser?.email ?? '',
      orderUser?.name ?? '',
    );

    // HitPay returns a redirect URL encoded as REDIRECT:<url> in failureReason
    const redirectUrl = charge.failureReason?.startsWith('REDIRECT:')
      ? charge.failureReason.slice('REDIRECT:'.length)
      : null;

    if (charge.status === 'SUCCEEDED') {
      const newlyPaidIds: string[] = [];
      for (const order of orders) {
        await this.handlePaymentSuccess(order.id, charge.providerRef, order.amountCents + order.feeCents, null);
        newlyPaidIds.push(order.id);
      }
      // Send receipt email for mock/direct-success providers
      this.sendReceiptEmail(newlyPaidIds).catch((e) =>
        this.logger.error(`Receipt email failed: ${e}`),
      );
    } else if (!redirectUrl) {
      // Real failure (not a redirect) — cancel orders and surface the error to the caller
      for (const order of orders) {
        await this.handlePaymentFailure(order.id, charge.failureReason ?? 'Provider declined');
      }
      // Clear idempotency key so the user can retry cleanly
      await this.redis.client.del(idempKey);
      throw new BadRequestException(
        charge.failureReason?.startsWith('HitPay error:')
          ? `Payment gateway error — please try again or contact support. (${charge.failureReason})`
          : (charge.failureReason ?? 'Payment could not be initiated. Please try again or contact support.'),
      );
    }
    // If redirectUrl: orders stay PENDING — HitPay webhook will confirm them
    // Store the payment_request_id (providerRef) on attempts so refunds work later
    if (redirectUrl && charge.providerRef) {
      await this.prisma.paymentAttempt.updateMany({
        where: { orderId: { in: orders.map((o) => o.id) }, status: 'PENDING' },
        data: { providerRef: charge.providerRef },
      });
    }

    const finalOrders = await this.prisma.order.findMany({
      where: { id: { in: orders.map((o) => o.id) } },
      include: { paymentAttempts: true },
    });

    return { ...this.buildResponse(finalOrders, subtotalCents, discountCents, feeCents, grandTotal), paymentUrl: redirectUrl };
  }

  private async reissuePaymentUrl(
    pendingOrders: Array<{ id: string; amountCents: number; feeCents: number | null; slotNumber: number; userId: string; idempotencyKey: string | null; [key: string]: unknown }>,
    paidOrders: Array<{ id: string; amountCents: number; feeCents: number | null; slotNumber: number; [key: string]: unknown }>,
    userId: string,
    idempotencyKey: string,
  ) {
    const allOrders = [...pendingOrders, ...paidOrders];
    if (!pendingOrders.length) return this.buildResponse(allOrders);

    const grandTotal = pendingOrders.reduce((s, o) => s + o.amountCents + (o.feeCents ?? 0), 0);
    const orderUser  = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
    const combinedId = pendingOrders.map((o) => o.id).join(',');

    const charge = await this.payment.charge(
      combinedId, grandTotal, 'PHP', idempotencyKey,
      orderUser?.email ?? '', orderUser?.name ?? '',
    );

    const redirectUrl = charge.failureReason?.startsWith('REDIRECT:')
      ? charge.failureReason.slice('REDIRECT:'.length)
      : null;

    if (charge.status === 'SUCCEEDED') {
      // Mock provider — confirm immediately
      for (const order of pendingOrders) {
        await this.handlePaymentSuccess(order.id, charge.providerRef, order.amountCents + (order.feeCents ?? 0), null);
      }
    }

    const finalOrders = await this.prisma.order.findMany({
      where: { id: { in: allOrders.map((o) => o.id) } },
      include: { paymentAttempts: true },
    });
    const sub   = pendingOrders.reduce((s, o) => s + o.amountCents, 0);
    const fee   = pendingOrders.reduce((s, o) => s + (o.feeCents ?? 0), 0);
    return { ...this.buildResponse(finalOrders, sub, 0, fee, grandTotal), paymentUrl: redirectUrl };
  }

  private buildResponse(
    orders: Array<{ amountCents: number; feeCents: number | null; slotNumber: number; id: string; [key: string]: unknown }>,
    subtotalCents?: number,
    discountCents?: number,
    feeCents?: number,
    grandTotalCents?: number,
  ) {
    const sub      = subtotalCents   ?? orders.reduce((s, o) => s + o.amountCents, 0);
    const discount = discountCents   ?? 0;
    const fee      = feeCents        ?? orders.reduce((s, o) => s + (o.feeCents ?? 0), 0);
    const grand    = grandTotalCents ?? sub - discount + fee;
    return { orders, subtotalCents: sub, discountCents: discount, feeCents: fee, grandTotalCents: grand, paymentUrl: null as string | null };
  }

  // ── Webhook handler ──────────────────────────────────────────────────────────

  async handleWebhook(orderId: string, status: 'SUCCEEDED' | 'FAILED', providerRef: string, amountCents: number, paymentMethod?: string) {
    // orderId from HitPay webhook is the reference_number = idempotencyKey (short form).
    // Resolve it back to the actual comma-joined order IDs stored in Redis.
    const resolvedRef = await this.redis.client.get(`payment:ref:${orderId}`) ?? await this.redis.client.get(`hitpay:ref:${orderId}`);
    const resolvedId  = resolvedRef ?? orderId;
    const ids = resolvedId.split(',').map((s) => s.trim()).filter(Boolean);
    const newlyPaidIds: string[] = [];

    for (const id of ids) {
      const order = await this.prisma.order.findUnique({ where: { id } });
      if (!order) { this.logger.warn(`Webhook for unknown orderId=${id}`); continue; }
      if (order.status === 'PAID' || order.status === 'REFUNDED') continue;
      if (status === 'SUCCEEDED') {
        await this.handlePaymentSuccess(id, providerRef, amountCents, null);
        newlyPaidIds.push(id);
      } else {
        await this.handlePaymentFailure(id, 'Webhook: payment failed');
      }
    }

    // Send one combined receipt email for all newly paid orders
    if (newlyPaidIds.length > 0) {
      this.sendReceiptEmail(newlyPaidIds, paymentMethod).catch((e) =>
        this.logger.error(`Receipt email failed: ${e}`),
      );
    }
  }

  // ── Get order ────────────────────────────────────────────────────────────────

  async getOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { paymentAttempts: true, refunds: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    return order;
  }

  getMyOrders(userId: string) {
    const staleAt = new Date(Date.now() - 3 * 60 * 1000);
    return this.prisma.order.findMany({
      where: {
        userId,
        status: { notIn: ['FAILED', 'CANCELLED'] },
        // Exclude PENDING orders older than 3 min — they are stale/abandoned
        NOT: { status: 'PENDING', createdAt: { lt: staleAt } },
      },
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
        `Your refund of ₱${(order.amountCents / 100).toLocaleString('en-PH')} has been processed.`,
      );
    }

    return refund;
  }

  // ── Fee info (for frontend display) ─────────────────────────────────────────

  getFeeInfo() {
    return this.getFeeValues();
  }

  // ── Re-fetch payment URL for an existing PENDING order ───────────────────────

  async getPaymentUrl(orderId: string, userId: string): Promise<{ paymentUrl: string | null }> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, userId: true, raffleId: true, amountCents: true, feeCents: true, status: true, idempotencyKey: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    if (order.status !== 'PENDING') throw new BadRequestException('Order is not PENDING');

    const orderUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    });

    const totalCents = order.amountCents + (order.feeCents ?? 0);
    const charge = await this.payment.charge(
      order.id,
      totalCents,
      'PHP',
      order.idempotencyKey ?? order.id,
      orderUser?.email ?? '',
      orderUser?.name ?? '',
    );

    const redirectUrl = charge.failureReason?.startsWith('REDIRECT:')
      ? charge.failureReason.slice('REDIRECT:'.length)
      : null;

    if (charge.status === 'SUCCEEDED') {
      // Mock provider — confirm immediately
      await this.handlePaymentSuccess(order.id, charge.providerRef, totalCents, null);
      return { paymentUrl: null };
    }

    return { paymentUrl: redirectUrl };
  }

  // ── Reconciliation cron ───────────────────────────────────────────────────────

  @Cron(CronExpression.EVERY_MINUTE)
  async reconcilePendingOrders(): Promise<void> {
    const staleAt = new Date(Date.now() - 3 * 60 * 1000);

    const staleOrders = await this.prisma.order.findMany({
      where: { status: 'PENDING', createdAt: { lt: staleAt } },
      select: { id: true, raffleId: true, slotNumber: true, userId: true },
    });

    if (!staleOrders.length) return;

    // Mark as CANCELLED (abandoned/expired, not a payment failure)
    await this.prisma.order.updateMany({
      where: { id: { in: staleOrders.map((o) => o.id) } },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    // Release each slot in Redis + DB
    for (const order of staleOrders) {
      try {
        await this.redis.releaseSlot(order.raffleId, order.slotNumber, order.userId);
        await this.prisma.slotReservation.updateMany({
          where: { raffleId: order.raffleId, slotNumber: order.slotNumber, userId: order.userId },
          data: { state: 'EXPIRED', releasedAt: new Date() },
        });
        await this.redis.publishGridUpdate(order.raffleId, { event: 'RELEASED', slotNumber: order.slotNumber });
      } catch (e) {
        this.logger.error(`Failed to release slot #${order.slotNumber} for order ${order.id}: ${e}`);
      }
    }

    this.logger.warn(`Reconciliation: cancelled ${staleOrders.length} abandoned PENDING order(s) and released their slots`);
  }

  // ── Internal helpers ──────────────────────────────────────────────────────────

  private async handlePaymentSuccess(orderId: string, providerRef: string, amountCents: number, rawWebhook: object | null) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { userId: true, raffleId: true, slotNumber: true, amountCents: true, feeCents: true, status: true },
    });
    if (!order) return;
    if (order.status === 'PAID') return; // idempotent

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'PAID', providerOrderId: providerRef, paidAt: new Date() },
      });
      await tx.paymentAttempt.updateMany({
        where: { orderId, status: 'PENDING' },
        data: { status: 'SUCCEEDED', providerRef, rawWebhook: rawWebhook ?? undefined },
      });
      await tx.slotReservation.updateMany({
        where: { raffleId: order.raffleId, slotNumber: order.slotNumber, userId: order.userId },
        data: { state: 'CONFIRMED', confirmedAt: new Date() },
      });

      // Create the Ticket record — this is what the draw pool queries
      // Use slotNumber as ticketNumber so the number the user chose matches their ticket
      const existingTicket = await tx.ticket.findUnique({
        where: { raffleId_ticketNumber: { raffleId: order.raffleId, ticketNumber: order.slotNumber } },
      });
      if (!existingTicket) {
        await tx.ticket.create({
          data: {
            ticketNumber: order.slotNumber,
            raffleId: order.raffleId,
            userId: order.userId,
            status: 'PAID',
            purchasedAt: new Date(),
          },
        });
        // Increment soldTickets counter
        await tx.raffle.update({
          where: { id: order.raffleId },
          data: { soldTickets: { increment: 1 } },
        });
      }
    });

    await this.redis.extendSlot(order.raffleId, order.slotNumber, order.userId, 86400);
    await this.redis.publishGridUpdate(order.raffleId, { event: 'CONFIRMED', slotNumber: order.slotNumber });
    await this.notifications.createForUser(
      order.userId, 'TICKET_PURCHASED', 'Payment Confirmed',
      `Ticket #${order.slotNumber} confirmed. ₱${((order.amountCents + (order.feeCents ?? 0)) / 100).toLocaleString('en-PH')} charged.`,
    );
    this.fraud.checkVelocity(order.userId, orderId).catch(() => {});

    // FCM push notification
    const fcmTokens = await this.prisma.fcmToken.findMany({
      where: { userId: order.userId },
      select: { token: true },
    });
    if (fcmTokens.length) {
      const tokens = fcmTokens.map((t) => t.token);
      const stale = await this.firebase.sendPushMulti(
        tokens,
        'Payment Confirmed ✅',
        `Ticket #${order.slotNumber} is yours! Good luck!`,
        { url: '/dashboard/tickets' },
      );
      if (stale.length) {
        await this.prisma.fcmToken.deleteMany({ where: { token: { in: stale } } });
      }
    }
  }

  private async sendReceiptEmail(orderIds: string[], paymentMethod?: string): Promise<void> {
    const orders = await this.prisma.order.findMany({
      where: { id: { in: orderIds } },
      include: {
        user: { select: { email: true, name: true } },
        raffle: { select: { title: true, drawDate: true } },
      },
    });
    if (!orders.length) return;

    const first = orders[0];
    if (!first.user.email) return; // phone-only user — no email receipt
    const webUrl = this.config.get<string>('WEB_URL', 'https://bys.beegoo.app');

    await this.email.sendTicketReceipt({
      toEmail:     first.user.email,
      toName:      first.user.name,
      raffleTitle: first.raffle.title,
      tickets: orders.map((o) => ({
        ticketNumber: o.slotNumber,
        slotNumber:   o.slotNumber,
        amountCents:  o.amountCents,
      })),
      feeCents:        orders.reduce((s, o) => s + (o.feeCents ?? 0), 0),
      grandTotalCents: orders.reduce((s, o) => s + o.amountCents + (o.feeCents ?? 0), 0),
      purchasedAt:  first.paidAt ?? new Date(),
      drawDate:     first.raffle.drawDate,
      dashboardUrl: `${webUrl}/dashboard/orders?payment=success`,
      paymentMethod,
    });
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
