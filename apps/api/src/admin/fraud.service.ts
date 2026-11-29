import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from '../admin/audit.service';

const VELOCITY_WINDOW_MS  = 60 * 60 * 1000; // 1 hour
const VELOCITY_THRESHOLD  = 3;               // >3 orders/user/hour triggers flag

@Injectable()
export class FraudService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  // ── Auto-flag on order creation (called by OrderService post-payment) ─────────

  async checkVelocity(userId: string, orderId: string): Promise<void> {
    const since = new Date(Date.now() - VELOCITY_WINDOW_MS);
    const count = await this.prisma.order.count({
      where: { userId, status: 'PAID', createdAt: { gte: since } },
    });
    if (count > VELOCITY_THRESHOLD) {
      const existing = await this.prisma.fraudFlag.findFirst({
        where: { userId, orderId, status: 'OPEN' },
      });
      if (!existing) {
        await this.prisma.fraudFlag.create({
          data: {
            userId,
            orderId,
            reason: `Velocity: ${count} paid orders in 1 hour (threshold: ${VELOCITY_THRESHOLD})`,
          },
        });
      }
    }
  }

  // ── Admin review queue ────────────────────────────────────────────────────────

  listFlags(status?: string) {
    return this.prisma.fraudFlag.findMany({
      where: status ? { status: status as never } : undefined,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async resolveFlag(flagId: string, note: string, dismiss: boolean, ctx: AuditContext) {
    const flag = await this.prisma.fraudFlag.findUnique({ where: { id: flagId } });
    if (!flag) throw new NotFoundException('Fraud flag not found');

    const updated = await this.prisma.fraudFlag.update({
      where: { id: flagId },
      data: {
        status: dismiss ? 'DISMISSED' : 'REVIEWED',
        reviewedBy: ctx.adminId,
        reviewNote: note,
        reviewedAt: new Date(),
      },
    });

    await this.audit.log(
      ctx,
      dismiss ? 'FRAUD_FLAG_RESOLVED' : 'FRAUD_FLAG_RESOLVED',
      'FraudFlag', flagId,
      { status: 'OPEN' },
      { status: updated.status, note },
    );
    return updated;
  }

  // ── Periodic sweep: auto-flag accounts with >10 FAILED orders (card testing) ──

  @Cron(CronExpression.EVERY_HOUR)
  async sweepCardTesting(): Promise<void> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const suspects = await this.prisma.order.groupBy({
      by: ['userId'],
      where: { status: 'FAILED', createdAt: { gte: since } },
      _count: true,
      having: { userId: { _count: { gt: 10 } } },
    });

    for (const s of suspects) {
      const existing = await this.prisma.fraudFlag.findFirst({
        where: { userId: s.userId, reason: { startsWith: 'CardTesting' }, status: 'OPEN' },
      });
      if (!existing) {
        await this.prisma.fraudFlag.create({
          data: {
            userId: s.userId,
            reason: `CardTesting: ${s._count} failed orders in 24h`,
          },
        });
      }
    }
  }
}
