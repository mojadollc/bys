import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';
import { PurchaseTicketDto, UpdateTicketStatusDto } from './ticket.dto';

@Injectable()
export class TicketService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  findByRaffle(raffleId: string) {
    return this.prisma.ticket.findMany({ where: { raffleId } });
  }

  findByUser(userId: string) {
    return this.prisma.ticket.findMany({ where: { userId } });
  }

  async purchase(dto: PurchaseTicketDto) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id: dto.raffleId } });
    if (!raffle) throw new NotFoundException('Raffle not found');
    if (raffle.status !== 'ACTIVE') throw new BadRequestException('Raffle is not active');
    if (raffle.soldTickets >= raffle.maxTickets) throw new BadRequestException('Raffle is sold out');

    // Use Redis to atomically get next ticket number
    const lockKey = `raffle:${dto.raffleId}:ticket_seq`;
    const ticketNumber = await this.redis.client.incr(lockKey);

    if (ticketNumber > raffle.maxTickets) {
      await this.redis.client.decr(lockKey);
      throw new BadRequestException('Raffle is sold out');
    }

    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.create({
        data: {
          ticketNumber,
          raffleId: dto.raffleId,
          userId: dto.userId,
          status: 'PAID',
          purchasedAt: new Date(),
        },
      });
      await tx.raffle.update({
        where: { id: dto.raffleId },
        data: { soldTickets: { increment: 1 } },
      });
      return ticket;
    });
  }

  async updateStatus(id: string, dto: UpdateTicketStatusDto) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return this.prisma.ticket.update({ where: { id }, data: { status: dto.status } });
  }
}
