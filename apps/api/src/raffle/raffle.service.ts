import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateRaffleDto, UpdateRaffleDto } from './raffle.dto';

@Injectable()
export class RaffleService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.raffle.findMany({
      where: { status: { not: 'DRAFT' } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllForAdmin() {
    return this.prisma.raffle.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findPublicOne(id: string) {
    const raffle = await this.findOne(id);
    if (raffle.status === 'DRAFT') throw new NotFoundException(`Raffle ${id} not found`);
    return raffle;
  }

  async findOne(id: string) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id } });
    if (!raffle) throw new NotFoundException(`Raffle ${id} not found`);
    return raffle;
  }

  create(dto: CreateRaffleDto) {
    const { status, drawDate, mechanics, prizes, imageUrl, countdownThreshold, ...rest } = dto;
    return this.prisma.raffle.create({
      data: {
        ...rest,
        drawDate: new Date(drawDate),
        ...(status && { status: status as never }),
        mechanics: (mechanics ?? []) as never,
        prizes: (prizes ?? []) as never,
        imageUrl: imageUrl ?? '',
        ...(countdownThreshold !== undefined && { countdownThreshold }),
      },
    });
  }

  async update(id: string, dto: UpdateRaffleDto) {
    await this.findOne(id);
    const { status, drawDate, mechanics, prizes, imageUrl, countdownThreshold, ...rest } = dto;
    return this.prisma.raffle.update({
      where: { id },
      data: {
        ...rest,
        ...(drawDate && { drawDate: new Date(drawDate) }),
        ...(status && { status: status as never }),
        ...(mechanics !== undefined && { mechanics: mechanics as never }),
        ...(prizes !== undefined && { prizes: prizes as never }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(countdownThreshold !== undefined && { countdownThreshold }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.$transaction(async (tx) => {
      // delete draw arena children first
      const drawEvent = await tx.drawEvent.findUnique({ where: { raffleId: id } });
      if (drawEvent) {
        await tx.drawMechanic.deleteMany({ where: { drawEventId: drawEvent.id } });
        await tx.witnessApproval.deleteMany({ where: { drawEventId: drawEvent.id } });
        await tx.drawSnapshot.deleteMany({ where: { drawEventId: drawEvent.id } });
        await tx.drawEvent.delete({ where: { id: drawEvent.id } });
      }
      const draw = await tx.draw.findUnique({ where: { raffleId: id } });
      if (draw) {
        await tx.winnerClaim.deleteMany({ where: { drawId: draw.id } });
        await tx.draw.delete({ where: { id: draw.id } });
      }
      await tx.paymentAttempt.deleteMany({ where: { order: { raffleId: id } } });
      await tx.refund.deleteMany({ where: { order: { raffleId: id } } });
      await tx.order.deleteMany({ where: { raffleId: id } });
      await tx.slotReservation.deleteMany({ where: { raffleId: id } });
      await tx.ticket.deleteMany({ where: { raffleId: id } });
      await tx.raffle.delete({ where: { id } });
    });
    return { message: 'Raffle deleted' };
  }
}
