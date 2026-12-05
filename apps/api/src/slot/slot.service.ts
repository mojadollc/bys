import {
  Injectable, NotFoundException, BadRequestException,
  ConflictException, ForbiddenException, Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';
import { ReserveSlotDto, ReleaseSlotDto, ConfirmSlotDto } from './slot.dto';

export const RESERVATION_TTL_SECONDS = 180; // default 3 minutes
export function getReservationTtl(): number {
  return +(process.env['SLOT_TTL_SECONDS'] ?? RESERVATION_TTL_SECONDS);
}

export interface SlotCell {
  slotNumber: number;
  state: 'AVAILABLE' | 'RESERVED' | 'CONFIRMED' | 'EXPIRED' | 'MINE';
  buyerInitial: string | null; // null = available; masked for privacy
  expiresAt: string | null;
  isOwn: boolean;
}

@Injectable()
export class SlotService {
  private readonly logger = new Logger(SlotService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  // ── Get grid ────────────────────────────────────────────────────────────────

  async getGrid(raffleId: string, requestingUserId?: string): Promise<SlotCell[]> {
    const raffle = await this.prisma.raffle.findUnique({
      where: { id: raffleId },
      select: { maxTickets: true, status: true },
    });
    if (!raffle) throw new NotFoundException('Raffle not found');

    // DB confirmed/reserved rows (only non-expired reserved)
    const dbRows = await this.prisma.slotReservation.findMany({
      where: {
        raffleId,
        OR: [
          { state: 'CONFIRMED' },
          { state: 'RESERVED', expiresAt: { gt: new Date() } },
        ],
      },
      select: { slotNumber: true, state: true, buyerInitial: true, userId: true, expiresAt: true },
    });

    // Live Redis reservations (may be ahead of DB for in-flight claims)
    const liveSlots = await this.redis.getLiveSlots(raffleId);

    const dbMap = new Map(dbRows.map((r) => [r.slotNumber, r]));

    const cells: SlotCell[] = [];
    for (let n = 1; n <= raffle.maxTickets; n++) {
      const db  = dbMap.get(n);
      const live = liveSlots.get(n);

      if (db?.state === 'CONFIRMED') {
        const isOwn = db.userId === requestingUserId;
        cells.push({
          slotNumber: n,
          state: isOwn ? 'MINE' : 'CONFIRMED',
          buyerInitial: isOwn ? null : db.buyerInitial,
          expiresAt: null,
          isOwn,
        });
      } else if (live) {
        // Redis says reserved — show as reserved regardless of DB lag
        const isOwn = live === requestingUserId;
        cells.push({
          slotNumber: n,
          state: isOwn ? 'MINE' : 'RESERVED',
          buyerInitial: isOwn ? null : this.maskInitial(live),
          expiresAt: db?.expiresAt?.toISOString() ?? null,
          isOwn,
        });
      } else {
        cells.push({ slotNumber: n, state: 'AVAILABLE', buyerInitial: null, expiresAt: null, isOwn: false });
      }
    }
    return cells;
  }

  // ── Reserve ─────────────────────────────────────────────────────────────────

  async reserve(dto: ReserveSlotDto, userId: string): Promise<{ reservation: object; expiresAt: string }> {
    const raffle = await this.prisma.raffle.findUnique({
      where: { id: dto.raffleId },
      select: { status: true, maxTickets: true },
    });
    if (!raffle) throw new NotFoundException('Raffle not found');
    if (raffle.status !== 'ACTIVE') throw new BadRequestException('Raffle is not active');
    if (dto.slotNumber < 1 || dto.slotNumber > raffle.maxTickets)
      throw new BadRequestException(`Slot must be between 1 and ${raffle.maxTickets}`);

    // Inline-sweep any expired reservations for this user in this raffle before checking
    const now = new Date();
    const expiredOwn = await this.prisma.slotReservation.findMany({
      where: { raffleId: dto.raffleId, userId, state: 'RESERVED', expiresAt: { lt: now } },
      select: { id: true, slotNumber: true },
    });
    if (expiredOwn.length) {
      for (const row of expiredOwn) {
        await this.redis.releaseSlot(dto.raffleId, row.slotNumber, userId);
        await this.redis.publishGridUpdate(dto.raffleId, { event: 'EXPIRED', slotNumber: row.slotNumber });
      }
      await this.prisma.slotReservation.updateMany({
        where: { id: { in: expiredOwn.map((r) => r.id) } },
        data: { state: 'EXPIRED', releasedAt: now },
      });
    }

    // Atomic Redis claim
    const ttl = getReservationTtl();
    const result = await this.redis.claimSlot(dto.raffleId, dto.slotNumber, userId, ttl);
    if (result === 0) throw new ConflictException('Slot is already taken. Please choose another.');

    const expiresAt = new Date(Date.now() + ttl * 1000);
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    const buyerInitial = (user?.name ?? 'U').charAt(0).toUpperCase();

    // Upsert DB record (idempotent on retry)
    const reservation = await this.prisma.slotReservation.upsert({
      where: { raffleId_slotNumber: { raffleId: dto.raffleId, slotNumber: dto.slotNumber } },
      create: {
        raffleId: dto.raffleId,
        slotNumber: dto.slotNumber,
        userId,
        state: 'RESERVED',
        buyerInitial,
        expiresAt,
      },
      update: {
        userId,
        state: 'RESERVED',
        buyerInitial,
        expiresAt,
        releasedAt: null,
      },
    });

    await this.redis.publishGridUpdate(dto.raffleId, {
      event: 'RESERVED',
      slotNumber: dto.slotNumber,
      buyerInitial,
    });

    return { reservation, expiresAt: expiresAt.toISOString() };
  }

  // ── Confirm (simulated — no real payment) ───────────────────────────────────

  async confirm(dto: ConfirmSlotDto, userId: string): Promise<object> {
    const row = await this.prisma.slotReservation.findUnique({
      where: { raffleId_slotNumber: { raffleId: dto.raffleId, slotNumber: dto.slotNumber } },
    });
    if (!row) throw new NotFoundException('Reservation not found');
    if (row.userId !== userId) throw new ForbiddenException('You do not own this reservation');
    if (row.state === 'CONFIRMED') throw new ConflictException('Slot already confirmed');
    if (row.state !== 'RESERVED') throw new BadRequestException('Reservation is not in RESERVED state');
    if (row.expiresAt < new Date()) throw new BadRequestException('Reservation has expired');

    // Extend Redis TTL to 24h (simulates confirmed/paid)
    await this.redis.extendSlot(dto.raffleId, dto.slotNumber, userId, 86400);

    const updated = await this.prisma.slotReservation.update({
      where: { id: row.id },
      data: { state: 'CONFIRMED', confirmedAt: new Date() },
    });

    await this.redis.publishGridUpdate(dto.raffleId, {
      event: 'CONFIRMED',
      slotNumber: dto.slotNumber,
      buyerInitial: row.buyerInitial,
    });

    return updated;
  }

  // ── Release ─────────────────────────────────────────────────────────────────

  async release(dto: ReleaseSlotDto, userId: string): Promise<{ message: string }> {
    const row = await this.prisma.slotReservation.findUnique({
      where: { raffleId_slotNumber: { raffleId: dto.raffleId, slotNumber: dto.slotNumber } },
    });
    if (!row) throw new NotFoundException('Reservation not found');
    if (row.userId !== userId) throw new ForbiddenException('You do not own this reservation');
    if (row.state === 'CONFIRMED') throw new BadRequestException('Confirmed slots cannot be released');

    await this.redis.releaseSlot(dto.raffleId, dto.slotNumber, userId);
    await this.prisma.slotReservation.update({
      where: { id: row.id },
      data: { state: 'EXPIRED', releasedAt: new Date() },
    });

    await this.redis.publishGridUpdate(dto.raffleId, {
      event: 'RELEASED',
      slotNumber: dto.slotNumber,
    });

    return { message: 'Slot released' };
  }

  // ── Reserve many (batch — used after guest login) ──────────────────────────

  async reserveMany(
    raffleId: string,
    slotNumbers: number[],
    userId: string,
  ): Promise<{ reserved: number[]; failed: number[] }> {
    const raffle = await this.prisma.raffle.findUnique({
      where: { id: raffleId },
      select: { status: true, maxTickets: true },
    });
    if (!raffle) throw new NotFoundException('Raffle not found');
    if (raffle.status !== 'ACTIVE') throw new BadRequestException('Raffle is not active');

    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    const buyerInitial = (user?.name ?? 'U').charAt(0).toUpperCase();
    const expiresAt = new Date(Date.now() + getReservationTtl() * 1000);
    const reserved: number[] = [];
    const failed: number[] = [];

    for (const slotNumber of slotNumbers) {
      if (slotNumber < 1 || slotNumber > raffle.maxTickets) { failed.push(slotNumber); continue; }
      const result = await this.redis.claimSlot(raffleId, slotNumber, userId, getReservationTtl());
      if (result === 0) { failed.push(slotNumber); continue; }

      await this.prisma.slotReservation.upsert({
        where: { raffleId_slotNumber: { raffleId, slotNumber } },
        create: { raffleId, slotNumber, userId, state: 'RESERVED', buyerInitial, expiresAt },
        update: { userId, state: 'RESERVED', buyerInitial, expiresAt, releasedAt: null },
      });
      await this.redis.publishGridUpdate(raffleId, { event: 'RESERVED', slotNumber, buyerInitial });
      reserved.push(slotNumber);
    }
    return { reserved, failed };
  }

  // ── Get my reservation ──────────────────────────────────────────────────────

  getMyReservations(raffleId: string, userId: string) {
    return this.prisma.slotReservation.findMany({
      where: { raffleId, userId, state: 'RESERVED', expiresAt: { gt: new Date() } },
    });
  }

  // ── Expiry sweep (cron every 30s) ───────────────────────────────────────────

  @Cron(CronExpression.EVERY_30_SECONDS)
  async sweepExpired(): Promise<void> {
    const expired = await this.prisma.slotReservation.findMany({
      where: { state: 'RESERVED', expiresAt: { lt: new Date() } },
      select: { id: true, raffleId: true, slotNumber: true, userId: true },
    });

    if (!expired.length) return;

    for (const row of expired) {
      // Release Redis key if still held (owner may have disconnected)
      await this.redis.releaseSlot(row.raffleId, row.slotNumber, row.userId);
      await this.redis.publishGridUpdate(row.raffleId, {
        event: 'EXPIRED',
        slotNumber: row.slotNumber,
      });
    }

    await this.prisma.slotReservation.updateMany({
      where: { id: { in: expired.map((r) => r.id) } },
      data: { state: 'EXPIRED', releasedAt: new Date() },
    });

    this.logger.log(`Swept ${expired.length} expired slot reservation(s)`);
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  /** Show only first initial — never full name — for privacy */
  private maskInitial(userId: string): string {
    // We only store the initial in DB; for Redis-only entries use a placeholder
    return userId.charAt(0).toUpperCase();
  }
}
