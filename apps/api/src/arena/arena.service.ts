import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from '../admin/audit.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ArenaService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notifications: NotificationService,
  ) {}

  // ── Draw Events (calendar) ────────────────────────────────────────────────

  async assertPublicRaffle(raffleId: string) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id: raffleId }, select: { status: true } });
    if (!raffle || raffle.status === 'DRAFT') throw new NotFoundException('Raffle not found');
  }

  async assertPublicEvent(id: string, byRaffle = false) {
    const event = await this.prisma.drawEvent.findUnique({
      where: byRaffle ? { raffleId: id } : { id },
      select: { raffle: { select: { status: true } } },
    });
    if (!event || event.raffle.status === 'DRAFT') throw new NotFoundException('Draw event not found');
  }

  async assertPublicSnapshot(id: string) {
    const snapshot = await this.prisma.drawSnapshot.findUnique({
      where: { id },
      select: { drawEvent: { select: { raffle: { select: { status: true } } } } },
    });
    if (!snapshot || snapshot.drawEvent.raffle.status === 'DRAFT') throw new NotFoundException('Snapshot not found');
  }

  listEvents(includeDrafts = false) {
    return this.prisma.drawEvent.findMany({
      ...(includeDrafts ? {} : { where: { raffle: { status: { not: 'DRAFT' } } } }),
      orderBy: { scheduledAt: 'asc' },
      include: {
        raffle: { select: { id: true, title: true, status: true, soldTickets: true, maxTickets: true, prizes: true } },
        mechanic: { select: { id: true, legalAuthRef: true, mechanicDesc: true, approvedAt: true } },
        witnesses: { select: { id: true, witnessName: true, witnessRole: true, status: true } },
        liveDrawPicks: {
          select: { prizeIndex: true, isRevealed: true, ticketNumber: true, winnerName: true, winnerId: true, revealedAt: true },
          orderBy: { prizeIndex: 'asc' },
        },
        _count: { select: { snapshots: true } },
      },
    });
  }

  async getEvent(drawEventId: string) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { id: true, title: true, status: true, soldTickets: true, maxTickets: true, drawDate: true } },
        mechanic: true,
        witnesses: true,
        snapshots: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    return ev;
  }

  async getEventByRaffle(raffleId: string) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { raffleId },
      include: {
        raffle: { select: { id: true, title: true, status: true, soldTickets: true, maxTickets: true, drawDate: true } },
        mechanic: { select: { id: true, legalAuthRef: true, mechanicDesc: true, approvedAt: true } },
        witnesses: { select: { id: true, witnessName: true, witnessRole: true, status: true, approvedAt: true } },
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    if (!ev) throw new NotFoundException('No draw event for this raffle');
    return ev;
  }

  async createEvent(
    raffleId: string,
    title: string,
    description: string,
    scheduledAt: Date,
    youtubeVideoId: string | undefined,
    ctx: AuditContext,
  ) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id: raffleId } });
    if (!raffle) throw new NotFoundException('Raffle not found');
    const existing = await this.prisma.drawEvent.findUnique({ where: { raffleId } });
    if (existing) throw new BadRequestException('Draw event already exists for this raffle');

    const ev = await this.prisma.drawEvent.create({
      data: { raffleId, title, description, scheduledAt, youtubeVideoId },
    });
    await this.audit.log(ctx, 'DRAW_EVENT_CREATED', 'DrawEvent', ev.id, null, { raffleId, title, scheduledAt });
    return ev;
  }

  async deleteEvent(drawEventId: string, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({ where: { id: drawEventId } });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status === 'LIVE') throw new BadRequestException('Cannot delete a draw event that is currently live');

    await this.prisma.$transaction(async (tx) => {
      await tx.liveDrawPick.deleteMany({ where: { drawEventId } });
      await tx.drawMechanic.deleteMany({ where: { drawEventId } });
      await tx.witnessApproval.deleteMany({ where: { drawEventId } });
      await tx.drawSnapshot.deleteMany({ where: { drawEventId } });
      // If a Draw record exists (completed draw), delete it and its claim
      const draw = await tx.draw.findUnique({ where: { raffleId: ev.raffleId } });
      if (draw) {
        await tx.winnerClaim.deleteMany({ where: { drawId: draw.id } });
        await tx.draw.delete({ where: { id: draw.id } });
      }
      await tx.drawEvent.delete({ where: { id: drawEventId } });
      // Reset raffle status back to ACTIVE so it can be reused or deleted
      await tx.raffle.update({ where: { id: ev.raffleId }, data: { status: 'ACTIVE' } });
    });
    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'DrawEvent', drawEventId, ev, null);
    return { message: 'Draw event deleted' };
  }

  async updateEvent(
    drawEventId: string,
    data: { title?: string; description?: string; scheduledAt?: Date; youtubeVideoId?: string; status?: string },
    ctx: AuditContext,
  ) {
    const ev = await this.prisma.drawEvent.findUnique({ where: { id: drawEventId } });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new BadRequestException('Invalid event update');
    const allowed = ['title', 'description', 'scheduledAt', 'youtubeVideoId'];
    if (Object.keys(data).some((key) => !allowed.includes(key))) {
      throw new BadRequestException('Only event details can be updated through this endpoint');
    }
    if (ev.status !== 'SCHEDULED' || ev.scrambleStartedAt) {
      throw new BadRequestException('A started draw event cannot be edited');
    }
    for (const key of ['title', 'description', 'youtubeVideoId'] as const) {
      const value = data[key];
      if (value !== undefined && (typeof value !== 'string' || value.length > 2000)) {
        throw new BadRequestException(`Invalid ${key}`);
      }
    }
    if (data.scheduledAt !== undefined && (
      (typeof data.scheduledAt !== 'string' && !(data.scheduledAt instanceof Date)) ||
      Number.isNaN(new Date(data.scheduledAt).getTime())
    )) {
      throw new BadRequestException('Invalid scheduledAt');
    }
    const updated = await this.prisma.drawEvent.update({
      where: { id: drawEventId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.scheduledAt !== undefined && { scheduledAt: new Date(data.scheduledAt) }),
        ...(data.youtubeVideoId !== undefined && { youtubeVideoId: data.youtubeVideoId }),
      },
    });
    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'DrawEvent', drawEventId, ev, data);
    return updated;
  }

  // ── Snapshots ─────────────────────────────────────────────────────────────

  async takeSnapshot(drawEventId: string, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({ where: { id: drawEventId } });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status !== 'SCHEDULED') throw new BadRequestException('Ticket snapshots are frozen once the draw goes live');

    const tickets = await this.prisma.ticket.findMany({
      where: { raffleId: ev.raffleId, status: 'PAID' },
      select: { id: true, userId: true },
      orderBy: { id: 'asc' },
    });

    const ticketIds = tickets.map((t) => t.id).sort();
    const participantIds = [...new Set(tickets.map((t) => t.userId))];
    const ticketPoolHash = createHash('sha256').update(ticketIds.join(',')).digest('hex');

    const snapshot = await this.prisma.drawSnapshot.create({
      data: {
        drawEventId,
        raffleId: ev.raffleId,
        ticketCount: tickets.length,
        participantCount: participantIds.length,
        ticketPoolHash,
        ticketIds,
        takenById: ctx.adminId,
      },
    });

    await this.audit.log(ctx, 'DRAW_SNAPSHOT_TAKEN', 'DrawSnapshot', snapshot.id, null, {
      ticketCount: tickets.length,
      participantCount: participantIds.length,
      ticketPoolHash,
    });
    return snapshot;
  }

  async verifySnapshot(snapshotId: string, claimedHash: string) {
    const s = await this.prisma.drawSnapshot.findUnique({ where: { id: snapshotId } });
    if (!s) throw new NotFoundException('Snapshot not found');
    return { match: s.ticketPoolHash === claimedHash, recorded: s.ticketPoolHash };
  }

  async getSnapshotTickets(snapshotId: string) {
    const s = await this.prisma.drawSnapshot.findUnique({
      where: { id: snapshotId },
      select: { id: true, ticketPoolHash: true, ticketCount: true, ticketIds: true, createdAt: true },
    });
    if (!s) throw new NotFoundException('Snapshot not found');
    return s;
  }

  // ── Witnesses ─────────────────────────────────────────────────────────────

  async addWitness(drawEventId: string, witnessName: string, witnessRole: string, notes?: string) {
    const ev = await this.prisma.drawEvent.findUnique({ where: { id: drawEventId } });
    if (!ev) throw new NotFoundException('Draw event not found');

    const approvedAt = new Date();
    const signatureHash = createHash('sha256')
      .update(`${witnessName}:${drawEventId}:${approvedAt.toISOString()}`)
      .digest('hex');

    return this.prisma.witnessApproval.create({
      data: { drawEventId, witnessName, witnessRole, signatureHash, status: 'PENDING', notes },
    });
  }

  async approveWitness(witnessId: string, ctx: AuditContext) {
    const w = await this.prisma.witnessApproval.findUnique({ where: { id: witnessId } });
    if (!w) throw new NotFoundException('Witness not found');
    return this.prisma.witnessApproval.update({
      where: { id: witnessId },
      data: { status: 'APPROVED', approvedAt: new Date() },
    });
  }

  // ── Draw Mechanic (legal authorization gate) ──────────────────────────────

  async recordMechanic(
    drawEventId: string,
    legalAuthRef: string,
    mechanicDesc: string,
    ctx: AuditContext,
  ) {
    const ev = await this.prisma.drawEvent.findUnique({ where: { id: drawEventId } });
    if (!ev) throw new NotFoundException('Draw event not found');
    const existing = await this.prisma.drawMechanic.findUnique({ where: { drawEventId } });
    if (existing) throw new BadRequestException('Mechanic already recorded for this event');

    const mechanic = await this.prisma.drawMechanic.create({
      data: { drawEventId, legalAuthRef, mechanicDesc, approvedById: ctx.adminId },
    });
    await this.audit.log(ctx, 'DRAW_AUTHORIZED', 'DrawMechanic', mechanic.id, null, { legalAuthRef, mechanicDesc });
    return mechanic;
  }

  // ── Draw Execution (gated) ────────────────────────────────────────────────

  /**
   * Actual draw execution is gated behind three hard requirements:
   *   1. A recorded DrawMechanic with a legal authorization reference
   *   2. At least one APPROVED witness
   *   3. At least one snapshot taken
   * Without all three, execution is refused with a descriptive error.
   */
  async executeDraw(drawEventId: string, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        mechanic: true,
        witnesses: { where: { status: 'APPROVED' } },
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
        liveDrawPicks: { orderBy: { prizeIndex: 'desc' } }, // grand prize = highest index
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status === 'COMPLETED') throw new BadRequestException('Draw already executed');
    if (ev.status === 'CANCELLED') throw new BadRequestException('Draw event is cancelled');

    if (!ev.mechanic) {
      throw new ForbiddenException(
        'Draw execution blocked: no legal authorization recorded. ' +
        'Record a DrawMechanic with a valid legalAuthRef before proceeding.',
      );
    }
    if (ev.witnesses.length === 0) {
      throw new ForbiddenException(
        'Draw execution blocked: at least one APPROVED witness is required.',
      );
    }
    if (ev.snapshots.length === 0) {
      throw new ForbiddenException(
        'Draw execution blocked: a ticket pool snapshot must be taken before execution.',
      );
    }

    const raffle = await this.prisma.raffle.findUnique({ where: { id: ev.raffleId } });
    if (!raffle) throw new NotFoundException('Raffle not found');
    // Allow ACTIVE or DRAWING status — raffle stays ACTIVE through the live draw
    if (raffle.status !== 'ACTIVE' && raffle.status !== 'DRAWING') {
      throw new BadRequestException('Raffle must be ACTIVE or DRAWING to finalize');
    }

    const configuredPrizes = Array.isArray(raffle.prizes) && raffle.prizes.length > 0
      ? raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];
    if (ev.status !== 'LIVE' || configuredPrizes.some((_, index) => {
      const pick = ev.liveDrawPicks.find((entry) => entry.prizeIndex === index);
      return !pick?.isRevealed || !pick.winningTicketId || !pick.winnerId || pick.ticketNumber == null;
    }) || ev.liveDrawPicks.length !== configuredPrizes.length) {
      throw new BadRequestException('Complete and reveal every locked live-draw prize before finalizing');
    }

    const snapshot = ev.snapshots[0];
    if (!snapshot || snapshot.ticketIds.length === 0) {
      throw new BadRequestException('A non-empty ticket snapshot is required');
    }

    const grandPick = ev.liveDrawPicks.find((pick) => pick.prizeIndex === configuredPrizes.length - 1);
    if (!grandPick?.winningTicketId || !grandPick.winnerId || grandPick.ticketNumber == null) {
      throw new BadRequestException('Grand prize pick is incomplete');
    }
    const winningTicketId = grandPick.winningTicketId;
    const winnerId = grandPick.winnerId;
    const winningTicketNumber = grandPick.ticketNumber;

    // Check if a Draw record already exists (idempotent finalize)
    const existingDraw = await this.prisma.draw.findUnique({ where: { raffleId: ev.raffleId } });
    if (existingDraw) {
      // Already finalized — just mark event COMPLETED
      await this.prisma.drawEvent.update({ where: { id: drawEventId }, data: { status: 'COMPLETED', completedAt: new Date() } });
      return existingDraw;
    }

    const draw = await this.prisma.$transaction(async (tx) => {
      const d = await tx.draw.create({
        data: {
          raffleId: ev.raffleId,
          winningTicketId,
          winnerId,
          drawEventId,
          snapshotId: snapshot.id,
          mechanicRef: ev.mechanic!.legalAuthRef,
        },
      });
      await tx.raffle.update({ where: { id: ev.raffleId }, data: { status: 'COMPLETED' } });
      await tx.drawEvent.update({ where: { id: drawEventId }, data: { status: 'COMPLETED', completedAt: new Date() } });
      return d;
    });

    await this.audit.log(ctx, 'DRAW_EXECUTED', 'Draw', draw.id, null, {
      raffleId: ev.raffleId,
      winnerId,
      winningTicketId,
      snapshotId: snapshot.id,
      mechanicRef: ev.mechanic!.legalAuthRef,
    });

    // Notify all revealed winners
    const allPicks = await this.prisma.liveDrawPick.findMany({
      where: { drawEventId, isRevealed: true },
    });
    for (const pick of allPicks) {
      if (pick.winnerId) {
        await this.notifications.createForUser(
          pick.winnerId, 'DRAW_RESULT',
          '🏆 You Won!',
          `Congratulations! Your ticket #${pick.ticketNumber} won ${pick.prizeLabel} in "${raffle.title}". Please submit your claim.`,
        );
      }
    }
    // If no live picks, notify the fallback winner
    if (allPicks.length === 0) {
      await this.notifications.createForUser(
        winnerId, 'DRAW_RESULT',
        '🏆 You Won!',
        `Congratulations! Your ticket #${winningTicketNumber} won the draw for "${raffle.title}". Please submit your claim.`,
      );
    }

    return draw;
  }

  // ── Live Draw Session ─────────────────────────────────────────────────────

  async seedSandbox(ctx: AuditContext) {

    return this.prisma.$transaction(async (tx) => {
      const raffle = await tx.raffle.create({
        data: {
          title: '[SANDBOX] Demo Draw',
          description: 'Sandbox demo raffle for testing the live draw arena.',
          prizeDescription: '2025 Honda Civic RS (Demo)',
          ticketPrice: 100,
          maxTickets: 50,
          soldTickets: 20,
          status: 'ACTIVE',
          drawDate: new Date(Date.now() + 86400000),
          prizes: [
            { label: '3rd Prize — ₱5,000 Cash' },
            { label: '2nd Prize — ₱20,000 Cash' },
            { label: 'Grand Prize — 2025 Honda Civic RS' },
          ],
        },
      });

      await tx.ticket.createMany({
        data: Array.from({ length: 20 }, (_, i) => ({
          ticketNumber: i + 1,
          raffleId: raffle.id,
          userId: ctx.adminId,
          status: 'PAID' as const,
          purchasedAt: new Date(),
        })),
      });

      const drawEvent = await tx.drawEvent.create({
        data: {
          raffleId: raffle.id,
          title: '[SANDBOX] Live Draw Demo',
          description: 'Full end-to-end sandbox demonstration of the live draw.',
          scheduledAt: new Date(),
          status: 'SCHEDULED',
        },
      });

      const tickets = await tx.ticket.findMany({
        where: { raffleId: raffle.id, status: 'PAID' },
        select: { id: true, userId: true },
        orderBy: { id: 'asc' },
      });
      const ticketIds = tickets.map((t) => t.id).sort();
      const ticketPoolHash = createHash('sha256').update(ticketIds.join(',')).digest('hex');
      await tx.drawSnapshot.create({
        data: {
          drawEventId: drawEvent.id,
          raffleId: raffle.id,
          ticketCount: tickets.length,
          participantCount: new Set(tickets.map((ticket) => ticket.userId)).size,
          ticketPoolHash,
          ticketIds,
          takenById: ctx.adminId,
        },
      });

      const approvedAt = new Date();
      const signatureHash = createHash('sha256')
        .update(`Sandbox Witness:${drawEvent.id}:${approvedAt.toISOString()}`)
        .digest('hex');
      await tx.witnessApproval.create({
        data: {
          drawEventId: drawEvent.id,
          witnessName: 'Sandbox Witness',
          witnessRole: 'Demo Auditor',
          signatureHash,
          status: 'APPROVED',
          approvedAt,
        },
      });
      await tx.drawMechanic.create({
        data: {
          drawEventId: drawEvent.id,
          legalAuthRef: 'SANDBOX-AUTH-2025-DEMO',
          mechanicDesc: 'Sandbox demo draw — random selection from paid ticket pool.',
          approvedById: ctx.adminId,
        },
      });
      await tx.auditLog.create({
        data: {
          adminId: ctx.adminId,
          action: 'DRAW_EVENT_CREATED',
          targetType: 'DrawEvent',
          targetId: drawEvent.id,
          after: { raffleId: raffle.id, sandbox: true, ticketCount: tickets.length },
          ipAddress: ctx.ipAddress,
        },
      });

      return {
        message: 'Sandbox seeded without deleting existing data. All 3 gates are satisfied.',
        raffleId: raffle.id,
        drawEventId: drawEvent.id,
        ticketCount: tickets.length,
        prizes: 3,
      };
    });
  }

  async startLiveDraw(drawEventId: string, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        mechanic: true,
        witnesses: { where: { status: 'APPROVED' } },
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
        raffle: { select: { id: true, title: true, prizes: true, soldTickets: true, maxTickets: true } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status !== 'SCHEDULED') throw new BadRequestException('Only a scheduled draw can go live');
    if (!ev.mechanic) throw new ForbiddenException('Legal authorization not recorded');
    if (ev.witnesses.length === 0) throw new ForbiddenException('No approved witness');
    if (ev.snapshots.length === 0) throw new ForbiddenException('No snapshot taken');

    const snapshot = ev.snapshots[0];
    if (!snapshot || snapshot.ticketIds.length === 0) {
      throw new BadRequestException('A non-empty ticket snapshot is required');
    }
    const tickets = await this.prisma.ticket.findMany({
      where: { raffleId: ev.raffleId, status: 'PAID', id: { in: snapshot.ticketIds } },
      select: { id: true, ticketNumber: true, userId: true },
    });
    if (tickets.length === 0) throw new BadRequestException('The locked ticket snapshot has no eligible paid tickets');

    await this.prisma.drawEvent.update({ where: { id: drawEventId }, data: { status: 'LIVE', liveStartedAt: new Date() } });

    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];

    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'DrawEvent', drawEventId, { status: ev.status }, { status: 'LIVE' });

    return { drawEventId, status: 'LIVE', ticketCount: tickets.length, prizes };
  }

  async startScramble(drawEventId: string, durationSec: number, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { prizes: true } },
        liveDrawPicks: { orderBy: { prizeIndex: 'desc' } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status !== 'LIVE') throw new BadRequestException('Draw is not live');
    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];
    const nextPrizeIndex = prizes.findIndex((_, index) => !ev.liveDrawPicks.some((pick) => pick.prizeIndex === index));
    if (nextPrizeIndex < 0) throw new BadRequestException('All prizes have already been drawn');
    if (nextPrizeIndex > 0 && !ev.liveDrawPicks.some((pick) => pick.prizeIndex === nextPrizeIndex - 1 && pick.isRevealed)) {
      throw new BadRequestException('Reveal the previous prize before starting another prize');
    }
    const latestPick = ev.liveDrawPicks[0];
    const currentSessionStarted = ev.scrambleStartedAt &&
      (!latestPick?.revealedAt || ev.scrambleStartedAt > latestPick.revealedAt);
    if (currentSessionStarted) {
      throw new BadRequestException('This drawing session has already started. Continue or retry its locked result; do not reshuffle.');
    }
    if (!Number.isInteger(durationSec) || durationSec < 10 || durationSec > 120) {
      throw new BadRequestException('Scramble duration must be between 10 and 120 seconds');
    }
    const startedAt = new Date();
    const claimed = await this.prisma.drawEvent.updateMany({
      where: { id: drawEventId, status: 'LIVE', scrambleStartedAt: ev.scrambleStartedAt },
      data: { scrambleStartedAt: startedAt, scrambleDurationSec: durationSec },
    });
    if (claimed.count !== 1) {
      throw new BadRequestException('The draw session changed. Refresh the arena before starting another session.');
    }
    const updated = await this.prisma.drawEvent.findUniqueOrThrow({ where: { id: drawEventId } });
    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'DrawEvent', drawEventId,
      { scrambleStartedAt: null }, { scrambleStartedAt: updated.scrambleStartedAt, scrambleDurationSec: durationSec });
    return { scrambleStartedAt: updated.scrambleStartedAt, scrambleDurationSec: durationSec };
  }

  async pickPrize(drawEventId: string, prizeIndex: number, ctx: AuditContext, idempotencyKey?: string) {
    // Idempotency keys are scoped to this draw to prevent cross-event key reuse.
    if (idempotencyKey) {
      const existing = await this.prisma.liveDrawPick.findUnique({ where: { idempotencyKey } });
      if (existing && (existing.drawEventId !== drawEventId || existing.prizeIndex !== prizeIndex)) {
        throw new BadRequestException('Idempotency key is already in use by another draw or prize');
      }
      if (existing) return { id: existing.id, prizeIndex: existing.prizeIndex, prizeLabel: existing.prizeLabel, isRevealed: existing.isRevealed, idempotent: true };
    }

    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { id: true, prizes: true } },
        liveDrawPicks: true,
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status !== 'LIVE') throw new BadRequestException('Draw is not live');
    if (!Number.isInteger(prizeIndex) || prizeIndex < 0) throw new BadRequestException('Invalid prize selection');

    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];
    if (prizeIndex >= prizes.length) throw new BadRequestException('Prize selection is out of range');
    const nextPrizeIndex = prizes.findIndex((_, index) => !ev.liveDrawPicks.some((pick) => pick.prizeIndex === index));
    if (prizeIndex !== nextPrizeIndex) throw new BadRequestException('Select the next undrawn prize in order');
    const existingPick = ev.liveDrawPicks.find((p) => p.prizeIndex === prizeIndex);
    if (existingPick) throw new BadRequestException('Prize already picked');
    if (nextPrizeIndex > 0 && !ev.liveDrawPicks.some((pick) => pick.prizeIndex === nextPrizeIndex - 1 && pick.isRevealed)) {
      throw new BadRequestException('Reveal the previous prize before starting another prize');
    }
    if (!ev.scrambleStartedAt || !ev.scrambleDurationSec) throw new BadRequestException('Start the drawing session before selecting a winner');
    const latestRevealedAt = ev.liveDrawPicks
      .filter((pick) => pick.isRevealed && pick.revealedAt)
      .reduce<Date | null>((latest, pick) => !latest || pick.revealedAt! > latest ? pick.revealedAt : latest, null);
    if (latestRevealedAt && ev.scrambleStartedAt <= latestRevealedAt) {
      throw new BadRequestException('Start a new shuffle session for each prize');
    }
    const scrambleEndsAt = ev.scrambleStartedAt.getTime() + ev.scrambleDurationSec * 1000;
    if (Date.now() < scrambleEndsAt) throw new BadRequestException('The drawing session is still in progress');

    const prizeLabel = prizes[prizeIndex]?.label ?? `Prize ${prizeIndex + 1}`;
    const snapshot = ev.snapshots[0];
    if (!snapshot || snapshot.ticketIds.length === 0) throw new BadRequestException('A non-empty ticket snapshot is required');
    const pickedTicketIds = ev.liveDrawPicks.map((p) => p.winningTicketId).filter(Boolean) as string[];
    const tickets = await this.prisma.ticket.findMany({
      where: { raffleId: ev.raffleId, status: 'PAID', id: { in: snapshot.ticketIds, notIn: pickedTicketIds } },
      include: { user: { select: { name: true } } },
      orderBy: { id: 'asc' },
    });
    const eligibleTickets = tickets.filter((ticket) => !pickedTicketIds.includes(ticket.id));
    if (eligibleTickets.length === 0) throw new BadRequestException('No eligible tickets remain from the locked snapshot');

    // Fisher-Yates uses cryptographic randomness; the wheel consumes this exact persisted order.
    const shuffled = [...eligibleTickets];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(0, i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    const winner = shuffled[0]!;
    const shuffledTicketIds = shuffled.map((ticket) => ticket.id);
    const shuffledTicketNumbers = shuffled.map((ticket) => ticket.ticketNumber);
    const shuffleHash = createHash('sha256')
      .update(JSON.stringify({ drawEventId, prizeIndex, shuffledTicketNumbers }))
      .digest('hex');

    const stableIdempotencyKey = idempotencyKey ?? `${drawEventId}-${prizeIndex}-${ev.scrambleStartedAt.toISOString()}`;
    let wasCreated = true;
    const pick = await this.prisma.liveDrawPick.create({
      data: {
        drawEventId,
        prizeIndex,
        prizeLabel,
        winningTicketId: winner.id,
        winnerId: winner.userId,
        ticketNumber: winner.ticketNumber,
        winnerName: winner.user.name,
        isRevealed: false,
        idempotencyKey: stableIdempotencyKey,
        shuffledTicketIds,
        shuffleHash,
        eligibleCount: eligibleTickets.length,
      },
    }).catch(async (error: unknown) => {
      const isUniqueConflict = typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
      if (!isUniqueConflict) throw error;
      const committed = await this.prisma.liveDrawPick.findUnique({
        where: { drawEventId_prizeIndex: { drawEventId, prizeIndex } },
      });
      if (!committed) throw error;
      wasCreated = false;
      return committed;
    });

    if (wasCreated) {
      await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'LiveDrawPick', pick.id, null, {
        prizeIndex, prizeLabel, eligibleCount: eligibleTickets.length, shuffleHash,
      });
    }

    return {
      id: pick.id,
      prizeIndex,
      prizeLabel,
      isRevealed: pick.isRevealed,
      eligibleCount: pick.eligibleCount,
      shuffleHash: pick.shuffleHash,
      shuffledTicketNumbers: wasCreated
        ? shuffledTicketNumbers
        : pick.shuffledTicketIds
            .map((ticketId) => tickets.find((ticket) => ticket.id === ticketId)?.ticketNumber)
            .filter((ticketNumber): ticketNumber is number => ticketNumber !== undefined),
      idempotent: !wasCreated,
    };
  }

  async revealPrize(drawEventId: string, prizeIndex: number, ctx: AuditContext) {
    const event = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      select: { status: true },
    });
    if (!event) throw new NotFoundException('Draw event not found');
    if (event.status !== 'LIVE') throw new BadRequestException('Only a live draw can reveal a winner');

    const pick = await this.prisma.liveDrawPick.findUnique({
      where: { drawEventId_prizeIndex: { drawEventId, prizeIndex } },
    });
    if (!pick) throw new NotFoundException('Prize not picked yet');
    if (pick.isRevealed) throw new BadRequestException('Already revealed');

    const revealedAt = new Date();
    const result = await this.prisma.liveDrawPick.updateMany({
      where: { id: pick.id, isRevealed: false },
      data: { isRevealed: true, revealedAt },
    });
    if (result.count !== 1) throw new BadRequestException('Winner was already revealed');

    const updated = await this.prisma.liveDrawPick.findUnique({
      where: { drawEventId_prizeIndex: { drawEventId, prizeIndex } },
    });
    if (!updated) throw new NotFoundException('Prize pick not found');

    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'LiveDrawPick', pick.id,
      { isRevealed: false }, { isRevealed: true, prizeIndex, ticketNumber: pick.ticketNumber, revealedAt });
    return updated;
  }

  async getDrawHistory(drawEventId: string) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { id: true, title: true, prizes: true, maxTickets: true } },
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
        mechanic: { select: { legalAuthRef: true, mechanicDesc: true, approvedAt: true } },
        witnesses: { where: { status: 'APPROVED' }, select: { witnessName: true, witnessRole: true, approvedAt: true } },
        liveDrawPicks: { orderBy: { prizeIndex: 'asc' } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');

    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];

    return {
      drawEventId: ev.id,
      raffleId: ev.raffleId,
      raffleTitle: ev.raffle.title,
      status: ev.status,
      scheduledAt: ev.scheduledAt,
      liveStartedAt: ev.liveStartedAt,
      completedAt: ev.completedAt,
      snapshot: ev.snapshots[0] ?? null,
      mechanic: ev.mechanic ?? null,
      witnesses: ev.witnesses,
      prizes: prizes.map((prize, i) => {
        const pick = ev.liveDrawPicks.find((p) => p.prizeIndex === i);
        return {
          prizeIndex: i,
          prizeLabel: prize.label,
          pick: pick ? {
            id: pick.id,
            ticketNumber: pick.ticketNumber,
            winnerName: pick.isRevealed ? pick.winnerName : null,
            winnerId: pick.isRevealed ? pick.winnerId : null,
            isRevealed: pick.isRevealed,
            pickedAt: pick.pickedAt,
            revealedAt: pick.revealedAt,
            eligibleCount: pick.eligibleCount,
            shuffleHash: pick.shuffleHash,
          } : null,
        };
      }),
    };
  }

  async getActivityLog(drawEventId: string) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { id: true, title: true, prizes: true } },
        mechanic: true,
        witnesses: { orderBy: { approvedAt: 'asc' } },
        snapshots: { orderBy: { createdAt: 'asc' } },
        liveDrawPicks: { orderBy: { prizeIndex: 'asc' } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');

    type LogEntry = {
      seq: number;
      at: Date;
      type: string;
      label: string;
      detail: string;
      proof: string | null;
    };

    const entries: LogEntry[] = [];
    let seq = 1;

    // Draw event created
    entries.push({
      seq: seq++,
      at: ev.createdAt,
      type: 'EVENT_CREATED',
      label: 'Draw event created',
      detail: `"${ev.title}" scheduled for ${ev.scheduledAt.toISOString()}`,
      proof: ev.id,
    });

    // Snapshots
    for (const s of ev.snapshots) {
      entries.push({
        seq: seq++,
        at: s.createdAt,
        type: 'SNAPSHOT_TAKEN',
        label: 'Ticket pool snapshot taken',
        detail: `${s.ticketCount} tickets · ${s.participantCount} participants`,
        proof: s.ticketPoolHash,
      });
    }

    // Witnesses
    for (const w of ev.witnesses) {
      if (w.status === 'APPROVED' && w.approvedAt) {
        entries.push({
          seq: seq++,
          at: w.approvedAt,
          type: 'WITNESS_APPROVED',
          label: `Witness approved: ${w.witnessName}`,
          detail: `Role: ${w.witnessRole}`,
          proof: w.signatureHash,
        });
      } else {
        entries.push({
          seq: seq++,
          at: w.createdAt,
          type: 'WITNESS_ADDED',
          label: `Witness added: ${w.witnessName}`,
          detail: `Role: ${w.witnessRole} · Status: ${w.status}`,
          proof: w.signatureHash,
        });
      }
    }

    // Legal authorization
    if (ev.mechanic) {
      entries.push({
        seq: seq++,
        at: ev.mechanic.approvedAt,
        type: 'LEGAL_AUTH_RECORDED',
        label: 'Legal authorization recorded',
        detail: `Ref: ${ev.mechanic.legalAuthRef} · ${ev.mechanic.mechanicDesc}`,
        proof: ev.mechanic.legalAuthRef,
      });
    }

    // Went live
    if (ev.liveStartedAt) {
      entries.push({
        seq: seq++,
        at: ev.liveStartedAt,
        type: 'DRAW_STARTED',
        label: '🔴 Draw went LIVE',
        detail: 'Admin started the live draw session',
        proof: null,
      });
    }

    // Per-prize picks and reveals
    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];

    for (const pick of ev.liveDrawPicks) {
      const prizeLabel = prizes[pick.prizeIndex]?.label ?? pick.prizeLabel;
      entries.push({
        seq: seq++,
        at: pick.pickedAt,
        type: 'TICKET_PICKED',
        label: `Winning ticket sealed for ${prizeLabel}`,
        detail: `A ticket has been randomly selected and sealed. Awaiting host reveal.`,
        proof: pick.winningTicketId,
      });

      if (pick.isRevealed && pick.revealedAt) {
        entries.push({
          seq: seq++,
          at: pick.revealedAt,
          type: 'WINNER_REVEALED',
          label: `Winner revealed: ${prizeLabel}`,
          detail: `🏆 ${pick.winnerName} · Ticket #${pick.ticketNumber}`,
          proof: pick.winningTicketId,
        });
      }
    }

    // Completed
    if (ev.completedAt) {
      entries.push({
        seq: seq++,
        at: ev.completedAt,
        type: 'DRAW_COMPLETED',
        label: '✅ Draw finalized & closed',
        detail: 'Raffle officially closed. All results are final.',
        proof: ev.id,
      });
    }

    // Sort chronologically
    entries.sort((a, b) => a.at.getTime() - b.at.getTime());
    // Re-sequence after sort
    entries.forEach((e, i) => { e.seq = i + 1; });

    return {
      drawEventId,
      raffleTitle: ev.raffle.title,
      status: ev.status,
      entries,
    };
  }

  async getLiveDrawState(drawEventId: string) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: {
        raffle: { select: { id: true, title: true, prizes: true, soldTickets: true, maxTickets: true } },
        snapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
        liveDrawPicks: { orderBy: { prizeIndex: 'asc' } },
      },
    });
    if (!ev) throw new NotFoundException('Draw event not found');

    const prizes = Array.isArray(ev.raffle.prizes) && (ev.raffle.prizes as unknown[]).length > 0
      ? ev.raffle.prizes as Array<{ label: string }>
      : [{ label: 'Grand Prize' }];

    // The public wheel uses the same frozen snapshot as the draw engine.
    const priorWinningIds = ev.liveDrawPicks.flatMap((pick) => pick.winningTicketId ? [pick.winningTicketId] : []);
    const snapshotIds = ev.snapshots[0]?.ticketIds ?? [];
    const paidTickets = snapshotIds.length > 0
      ? await this.prisma.ticket.findMany({
          where: {
            raffleId: ev.raffleId,
            status: 'PAID',
            id: { in: snapshotIds, notIn: priorWinningIds },
          },
          select: { ticketNumber: true },
          orderBy: { ticketNumber: 'asc' },
        })
      : [];
    const ticketNumbers = paidTickets.map(t => t.ticketNumber);
    const committedTicketIds = ev.liveDrawPicks.flatMap((pick) => pick.shuffledTicketIds);
    const committedTickets = committedTicketIds.length > 0
      ? await this.prisma.ticket.findMany({
          where: { id: { in: committedTicketIds } },
          select: { id: true, ticketNumber: true },
        })
      : [];
    const ticketNumberById = new Map(committedTickets.map((ticket) => [ticket.id, ticket.ticketNumber]));

    // Derive wheel phase for each pick:
    // 'spinning'  — scramble active
    // 'stopped'   — scramble done, pick committed, not yet revealed (mystery phase)
    // 'revealed'  — isRevealed = true
    const now = Date.now();
    const scrambleEndedAt = ev.scrambleStartedAt && ev.scrambleDurationSec
      ? new Date(ev.scrambleStartedAt).getTime() + ev.scrambleDurationSec * 1000
      : null;
    const scrambleActive = scrambleEndedAt ? now < scrambleEndedAt : false;

    return {
      drawEventId,
      status: ev.status,
      raffleTitle: ev.raffle.title,
      prizes,
      raffle: { soldTickets: ev.raffle.soldTickets, maxTickets: ev.raffle.maxTickets },
      snapshot: ev.snapshots[0] ? {
        ticketCount: ev.snapshots[0].ticketCount,
        participantCount: ev.snapshots[0].participantCount,
        ticketPoolHash: ev.snapshots[0].ticketPoolHash,
        createdAt: ev.snapshots[0].createdAt,
      } : null,
      ticketNumbers, // Actual PAID ticket numbers from the frozen snapshot for the roulette wheel
      scrambleStartedAt: ev.scrambleStartedAt,
      scrambleDurationSec: ev.scrambleDurationSec,
      scrambleActive,
      picks: ev.liveDrawPicks.map((p) => ({
        prizeIndex: p.prizeIndex,
        prizeLabel: p.prizeLabel,
        isRevealed: p.isRevealed,
        ticketNumber: p.ticketNumber,
        winnerName: p.isRevealed ? p.winnerName : null,
        revealedAt: p.revealedAt,
        pickedAt: p.pickedAt,
        eligibleCount: p.eligibleCount,
        shuffleHash: p.shuffleHash,
        shuffleHashFormat: !p.shuffleHash
          ? 'unavailable'
          : p.shuffleHash === createHash('sha256').update(p.shuffledTicketIds.join(',')).digest('hex')
            ? 'legacy-ticket-id-sequence'
            : 'ordered-ticket-number-sequence-v1',
        shuffledTicketNumbers: p.shuffledTicketIds
          .map((ticketId) => ticketNumberById.get(ticketId))
          .filter((ticketNumber): ticketNumber is number => ticketNumber !== undefined),
        // wheelPhase drives public UI state machine.
        // A pick that already has a committed winningTicketId is always 'stopped' or 'revealed'
        // regardless of whether a scramble is currently active (which belongs to the NEXT prize).
        wheelPhase: p.isRevealed
          ? 'revealed'
          : p.winningTicketId
            ? 'stopped'          // ticket committed, awaiting reveal
            : scrambleActive ? 'spinning' : 'stopped',
      })),
    };
  }

  async resetDraw(drawEventId: string, ctx: AuditContext) {
    const ev = await this.prisma.drawEvent.findUnique({
      where: { id: drawEventId },
      include: { liveDrawPicks: true },
    });
    if (!ev) throw new NotFoundException('Draw event not found');
    if (ev.status === 'COMPLETED') throw new BadRequestException('Cannot reset a completed draw — result is committed');

    // Once a session starts or a pick is committed, preserve the audit trail and winner.
    if (ev.scrambleStartedAt || ev.liveDrawPicks.length > 0) {
      throw new BadRequestException('A started or committed draw cannot be reset. Drawing sessions are immutable.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.liveDrawPick.deleteMany({ where: { drawEventId } });
      await tx.drawEvent.update({
        where: { id: drawEventId },
        data: { scrambleStartedAt: null, scrambleDurationSec: null },
      });
    });

    await this.audit.log(ctx, 'DRAW_EVENT_UPDATED', 'DrawEvent', drawEventId,
      { status: ev.status }, { action: 'RESET', picksCleared: ev.liveDrawPicks.length });

    return { message: 'Draw reset. All picks cleared. Scramble can be restarted.' };
  }

  // ── Result Publication ────────────────────────────────────────────────────

  async publishResult(drawId: string, ctx: AuditContext) {
    const draw = await this.prisma.draw.findUnique({ where: { id: drawId } });
    if (!draw) throw new NotFoundException('Draw not found');
    if (draw.resultPublishedAt) throw new BadRequestException('Result already published');

    const updated = await this.prisma.draw.update({
      where: { id: drawId },
      data: { resultPublishedAt: new Date() },
      include: {
        winningTicket: { include: { user: { select: { id: true, name: true } } } },
        raffle: { select: { id: true, title: true } },
      },
    });

    await this.audit.log(ctx, 'DRAW_RESULT_PUBLISHED', 'Draw', drawId, null, { publishedAt: updated.resultPublishedAt });
    return updated;
  }

  async getPublicResult(raffleId: string) {
    const draw = await this.prisma.draw.findUnique({
      where: { raffleId },
      include: {
        winningTicket: { select: { ticketNumber: true, user: { select: { name: true } } } },
        raffle: { select: { id: true, title: true, prizeDescription: true } },
      },
    });
    if (!draw) throw new NotFoundException('No draw result for this raffle');
    if (!draw.resultPublishedAt) throw new ForbiddenException('Result not yet published');

    // Fetch revealed picks via drawEventId
    const picks = draw.drawEventId
      ? await this.prisma.liveDrawPick.findMany({
          where: { drawEventId: draw.drawEventId, isRevealed: true },
          orderBy: { prizeIndex: 'asc' },
          select: { prizeIndex: true, prizeLabel: true, ticketNumber: true, winnerName: true, winnerId: true, revealedAt: true },
        })
      : [];

    const winnerIds = [...new Set(picks.map((p) => p.winnerId).filter(Boolean) as string[])];
    const users = winnerIds.length > 0
      ? await this.prisma.user.findMany({
          where: { id: { in: winnerIds } },
          select: { id: true, avatarUrl: true, phone: true },
        })
      : [];
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    function maskPhone(phone: string | null): string | null {
      if (!phone) return null;
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 4) return '***';
      return `${digits.slice(0, 3)}${'*'.repeat(Math.max(0, digits.length - 6))}${digits.slice(-3)}`;
    }

    return {
      raffleId: draw.raffleId,
      raffleTitle: draw.raffle.title,
      prizeDescription: draw.raffle.prizeDescription,
      winnerName: draw.winningTicket.user.name,
      winningTicketNumber: draw.winningTicket.ticketNumber,
      drawnAt: draw.drawnAt,
      resultPublishedAt: draw.resultPublishedAt,
      verificationStatus: draw.verificationStatus,
      mechanicRef: draw.mechanicRef,
      winners: picks.map((p) => {
        const u = p.winnerId ? userMap[p.winnerId] : null;
        return {
          prizeIndex: p.prizeIndex,
          prizeLabel: p.prizeLabel,
          winnerName: p.winnerName,
          ticketNumber: p.ticketNumber,
          avatarUrl: u?.avatarUrl ?? null,
          maskedPhone: maskPhone(u?.phone ?? null),
          revealedAt: p.revealedAt,
        };
      }),
    };
  }

  // ── Winner Verification ───────────────────────────────────────────────────

  async verifyWinner(drawId: string, ctx: AuditContext) {
    const draw = await this.prisma.draw.findUnique({ where: { id: drawId } });
    if (!draw) throw new NotFoundException('Draw not found');
    const updated = await this.prisma.draw.update({
      where: { id: drawId },
      data: { verificationStatus: 'VERIFIED' },
    });
    await this.audit.log(ctx, 'DRAW_WINNER_VERIFIED', 'Draw', drawId,
      { verificationStatus: 'UNVERIFIED' }, { verificationStatus: 'VERIFIED' });
    return updated;
  }

  // ── Winner Claims ─────────────────────────────────────────────────────────

  async submitClaim(
    drawId: string,
    userId: string,
    fullName: string,
    contactEmail: string,
    contactPhone: string,
    idDocRef: string,
    notes: string | undefined,
  ) {
    const draw = await this.prisma.draw.findUnique({ where: { id: drawId } });
    if (!draw) throw new NotFoundException('Draw not found');
    if (draw.winnerId !== userId) throw new ForbiddenException('Only the winner can submit a claim');
    if (!draw.resultPublishedAt) throw new BadRequestException('Result not yet published');

    const existing = await this.prisma.winnerClaim.findUnique({ where: { drawId } });
    if (existing) throw new BadRequestException('Claim already submitted');

    return this.prisma.winnerClaim.create({
      data: { drawId, userId, fullName, contactEmail, contactPhone, idDocRef, notes },
    });
  }

  async reviewClaim(claimId: string, status: 'APPROVED' | 'REJECTED', reviewNote: string, ctx: AuditContext) {
    const claim = await this.prisma.winnerClaim.findUnique({ where: { id: claimId } });
    if (!claim) throw new NotFoundException('Claim not found');
    const updated = await this.prisma.winnerClaim.update({
      where: { id: claimId },
      data: { status, reviewedBy: ctx.adminId, reviewedAt: new Date(), reviewNote },
    });
    await this.audit.log(ctx, 'DRAW_CLAIM_SUBMITTED', 'WinnerClaim', claimId,
      { status: claim.status }, { status, reviewNote });
    return updated;
  }

  listClaims(status?: string) {
    return this.prisma.winnerClaim.findMany({
      where: status ? { status: status as never } : undefined,
      include: { draw: { include: { raffle: { select: { id: true, title: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  getMyClaim(userId: string) {
    return this.prisma.winnerClaim.findFirst({
      where: { userId },
      include: { draw: { include: { raffle: { select: { id: true, title: true } } } } },
    });
  }
}
