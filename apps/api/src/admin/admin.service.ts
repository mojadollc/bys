import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { Prisma } from '@prisma/client';
import { AuditService, AuditContext } from './audit.service';
import { NotificationService } from '../notification/notification.service';

/**
 * PURCHASE_BONUS rewards are disabled pending specific authorization.
 * Set ENABLE_PURCHASE_REWARDS=true in env only after legal/provider approval.
 */
const PURCHASE_REWARDS_ENABLED = process.env.ENABLE_PURCHASE_REWARDS === 'true';

const SAFE_USER = {
  id: true, email: true, name: true, role: true, phone: true,
  isEmailVerified: true, referralCode: true, rewardPoints: true,
  createdAt: true, updatedAt: true,
} as const;

@Injectable()
export class AdminService {
  constructor(
    public prisma: PrismaService,
    private audit: AuditService,
    private notifications: NotificationService,
  ) {}

  // ── Platform stats ────────────────────────────────────────────────────────────

  async getStats() {
    const [users, raffles, orders, revenue, openFlags] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.raffle.count(),
      this.prisma.order.count(),
      this.prisma.order.aggregate({ where: { status: 'PAID' }, _sum: { amountCents: true } }),
      this.prisma.fraudFlag.count({ where: { status: 'OPEN' } }),
    ]);
    const [ordersByStatus, rafflesByStatus] = await Promise.all([
      this.prisma.order.groupBy({ by: ['status'], _count: true }),
      this.prisma.raffle.groupBy({ by: ['status'], _count: true }),
    ]);
    return {
      users,
      raffles,
      orders,
      revenueCents: revenue._sum.amountCents ?? 0,
      openFraudFlags: openFlags,
      ordersByStatus: Object.fromEntries(ordersByStatus.map((r) => [r.status, r._count])),
      rafflesByStatus: Object.fromEntries(rafflesByStatus.map((r) => [r.status, r._count])),
    };
  }

  // ── User management ───────────────────────────────────────────────────────────

  listUsers(search?: string) {
    return this.prisma.user.findMany({
      where: search ? {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { name:  { contains: search, mode: 'insensitive' } },
        ],
      } : undefined,
      select: SAFE_USER,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...SAFE_USER,
        orders: {
          select: {
            id: true, status: true, amountCents: true, slotNumber: true,
            createdAt: true, paidAt: true,
            raffle: { select: { id: true, title: true, prizeDescription: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        tickets: {
          select: {
            id: true, ticketNumber: true, status: true, purchasedAt: true, createdAt: true,
            raffle: { select: { id: true, title: true, status: true, drawDate: true, prizeDescription: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        slotReservations: {
          where: { state: { in: ['RESERVED', 'CONFIRMED'] } },
          select: { slotNumber: true, state: true, createdAt: true, expiresAt: true,
            raffle: { select: { id: true, title: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        rewards:    { select: { id: true, type: true, points: true, description: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 20 },
        fraudFlags: { select: { id: true, reason: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 10 },
        referralsMade: { select: { id: true, createdAt: true, referred: { select: { id: true, name: true, email: true } } }, take: 20 },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    // Last known IP from audit logs (any action by or targeting this user)
    const lastAudit = await this.prisma.auditLog.findFirst({
      where: { OR: [{ adminId: id }, { targetId: id }] },
      select: { ipAddress: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    // Order stats
    const orderStats = await this.prisma.order.groupBy({
      by: ['status'], where: { userId: id }, _count: true, _sum: { amountCents: true },
    });

    return {
      ...user,
      lastIp: lastAudit?.ipAddress ?? null,
      lastSeenAt: lastAudit?.createdAt ?? null,
      orderStats: Object.fromEntries(orderStats.map((r) => [r.status, { count: r._count, totalCents: r._sum.amountCents ?? 0 }])),
      totalSpentCents: orderStats.filter((r) => r.status === 'PAID').reduce((s, r) => s + (r._sum.amountCents ?? 0), 0),
      totalTickets: (user as { tickets: unknown[] }).tickets.length,
    };
  }

  async changeUserRole(targetId: string, role: 'USER' | 'ADMIN', ctx: AuditContext) {
    const before = await this.prisma.user.findUnique({ where: { id: targetId }, select: { role: true } });
    if (!before) throw new NotFoundException('User not found');
    if (before.role === role) throw new BadRequestException('User already has that role');
    const after = await this.prisma.user.update({ where: { id: targetId }, data: { role }, select: SAFE_USER });
    await this.audit.log(ctx, 'USER_ROLE_CHANGED', 'User', targetId, before, { role });
    return after;
  }

  async banUser(targetId: string, ctx: AuditContext) {
    if (targetId === ctx.adminId) throw new ForbiddenException('Cannot ban yourself');
    const user = await this.prisma.user.findUnique({ where: { id: targetId }, select: { role: true, email: true } });
    if (!user) throw new NotFoundException('User not found');
    // Ban = revoke all refresh tokens + mark role as USER (no hard-delete)
    await this.prisma.refreshToken.deleteMany({ where: { userId: targetId } });
    await this.audit.log(ctx, 'USER_BANNED', 'User', targetId, { email: user.email }, null);
    return { message: 'User sessions revoked' };
  }

  async deleteUser(targetId: string, ctx: AuditContext) {
    if (targetId === ctx.adminId) throw new ForbiddenException('Cannot delete yourself');
    const user = await this.prisma.user.findUnique({ where: { id: targetId }, select: { role: true, email: true, name: true } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === 'ADMIN') throw new ForbiddenException('Cannot delete an admin account');

    // Write audit log BEFORE the transaction (uses targetId, not the deleted user as admin)
    await this.audit.log(ctx, 'USER_BANNED', 'User', targetId, { email: user.email, name: user.name }, { deleted: true });

    await this.prisma.$transaction(async (tx) => {
      // 1. Nullify/delete audit logs where this user was the acting admin (no cascade on adminId)
      await tx.auditLog.deleteMany({ where: { adminId: targetId } });
      // 2. Fix SubAdminPermission.grantedById FK (no cascade)
      await tx.subAdminPermission.deleteMany({ where: { grantedById: targetId } });
      // 3. Delete non-cascaded relations
      await tx.fraudFlag.deleteMany({ where: { userId: targetId } });
      await tx.referral.deleteMany({ where: { OR: [{ referrerId: targetId }, { referredId: targetId }] } });
      // 4. Delete orders and their children (PaymentAttempt/Refund have no cascade on orderId)
      const orders = await tx.order.findMany({ where: { userId: targetId }, select: { id: true } });
      const orderIds = orders.map((o) => o.id);
      if (orderIds.length) {
        await tx.paymentAttempt.deleteMany({ where: { orderId: { in: orderIds } } });
        await tx.refund.deleteMany({ where: { orderId: { in: orderIds } } });
      }
      await tx.order.deleteMany({ where: { userId: targetId } });
      // 5. Delete tickets (Draw.winningTicketId has no cascade — block delete if user won a draw)
      const wonDraw = await tx.draw.findFirst({ where: { winnerId: targetId } });
      if (wonDraw) throw new Error('Cannot delete a user who has won a draw — archive them instead');
      await tx.ticket.deleteMany({ where: { userId: targetId } });
      // 6. Finally delete the user (cascades: notifications, rewards, refreshTokens,
      //    slotReservations, referralLinks, pushSubscriptions, fcmTokens, supportConversations)
      await tx.user.delete({ where: { id: targetId } });
    });

    return { message: `User ${user.name} deleted` };
  }

  // ── Order oversight ───────────────────────────────────────────────────────────

  listOrders(status?: string) {
    return (this.prisma.order as any).findMany({
      where: status ? { status } : undefined,
      include: {
        user:   { select: { id: true, name: true, email: true, phone: true, lastIp: true, lastCity: true, lastCountry: true } },
        raffle: { select: { id: true, title: true } },
        paymentAttempts: { orderBy: { createdAt: 'desc' }, take: 1 },
        refunds: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
  }

  async adminRefund(orderId: string, reason: string, ctx: AuditContext) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { paymentAttempts: { where: { status: 'SUCCEEDED' }, take: 1 } },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== 'PAID') throw new BadRequestException('Only PAID orders can be refunded');

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: orderId }, data: { status: 'REFUNDED' } });
      await tx.refund.create({
        data: {
          orderId,
          amountCents: order.amountCents,
          reason: `[ADMIN] ${reason}`,
          status: 'SUCCEEDED',
          processedAt: new Date(),
        },
      });
      await tx.slotReservation.updateMany({
        where: { raffleId: order.raffleId, slotNumber: order.slotNumber },
        data: { state: 'EXPIRED', releasedAt: new Date() },
      });
    });

    await this.audit.log(ctx, 'ORDER_REFUNDED', 'Order', orderId, { status: 'PAID' }, { status: 'REFUNDED', reason });
    await this.notifications.createForUser(order.userId, 'SYSTEM', 'Refund Issued',
      `An admin has issued a refund of ₱${(order.amountCents / 100).toLocaleString('en-PH')} for your order.`);
    return { message: 'Refund issued' };
  }

  // ── Rewards ledger ────────────────────────────────────────────────────────────

  getRewardsLedger(userId: string) {
    return this.prisma.reward.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async creditReward(userId: string, points: number, description: string, ctx: AuditContext) {
    if (points <= 0) throw new BadRequestException('Points must be positive');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.reward.create({ data: { userId, type: 'ADMIN_CREDIT', points, description } });
      await tx.user.update({ where: { id: userId }, data: { rewardPoints: { increment: points } } });
    });

    await this.audit.log(ctx, 'REWARD_CREDITED', 'User', userId, null, { points, description });
    return { message: `Credited ${points} points` };
  }

  async debitReward(userId: string, points: number, description: string, ctx: AuditContext) {
    if (points <= 0) throw new BadRequestException('Points must be positive');
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { rewardPoints: true } });
    if (!user) throw new NotFoundException('User not found');
    if (user.rewardPoints < points) throw new BadRequestException('Insufficient reward points');

    await this.prisma.$transaction(async (tx) => {
      await tx.reward.create({ data: { userId, type: 'ADMIN_DEBIT', points: -points, description } });
      await tx.user.update({ where: { id: userId }, data: { rewardPoints: { decrement: points } } });
    });

    await this.audit.log(ctx, 'REWARD_DEBITED', 'User', userId, null, { points, description });
    return { message: `Debited ${points} points` };
  }

  /** Purchase-triggered raffle-entry rewards — DISABLED pending authorization. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async grantPurchaseReward(_userId: string, _orderId: string): Promise<void> {
    if (!PURCHASE_REWARDS_ENABLED) {
      // Intentionally no-op. Do not remove this guard without written authorization.
      return;
    }
    // Implementation placeholder — activate only after legal/provider approval.
  }

  // ── Sub-admin management ──────────────────────────────────────────────────────

  async setSubAdmin(userId: string, permissions: string[] = [], ctx: AuditContext) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.id === ctx.adminId) throw new ForbiddenException('Cannot modify your own permissions');

    await this.prisma.subAdminPermission.upsert({
      where:  { userId },
      create: { userId, permissions, grantedById: ctx.adminId },
      update: { permissions, grantedById: ctx.adminId },
    });

    const newRole = permissions.length > 0 ? 'SUB_ADMIN' : 'USER';
    if (user.role !== newRole && user.role !== 'ADMIN') {
      await this.prisma.$executeRaw(
        Prisma.sql`UPDATE users SET role = ${newRole}::"UserRole" WHERE id = ${userId}`
      );
    }

    await this.audit.log(ctx, 'USER_ROLE_CHANGED', 'User', userId,
      { role: user.role }, { role: newRole, permissions });
    return { userId, permissions, message: 'Sub-admin permissions saved' };
  }

  async removeSubAdmin(userId: string, ctx: AuditContext) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.subAdminPermission.deleteMany({ where: { userId } });
    if ((user.role as string) === 'SUB_ADMIN') {
      await this.prisma.$executeRaw(
        Prisma.sql`UPDATE users SET role = 'USER'::"UserRole" WHERE id = ${userId}`
      );
    }
    await this.audit.log(ctx, 'USER_ROLE_CHANGED', 'User', userId, { role: user.role }, { role: 'USER' });
    return { message: 'Sub-admin access removed' };
  }
}
