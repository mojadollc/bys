import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class DrawService {
  constructor(private prisma: PrismaService) {}

  async executeDraw(raffleId: string) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id: raffleId } });
    if (!raffle) throw new NotFoundException('Raffle not found');
    if (raffle.status !== 'ACTIVE') throw new BadRequestException('Raffle must be ACTIVE to draw');
    const event = await this.prisma.drawEvent.findUnique({ where: { raffleId } });
    if (event) throw new BadRequestException('This raffle has a draw event; finalize its locked result through the arena');

    const tickets = await this.prisma.ticket.findMany({
      where: { raffleId, status: 'PAID' },
    });
    if (tickets.length === 0) throw new BadRequestException('No paid tickets for this raffle');

    const winner = tickets[Math.floor(Math.random() * tickets.length)];

    return this.prisma.$transaction(async (tx) => {
      const draw = await tx.draw.create({
        data: {
          raffleId,
          winningTicketId: winner.id,
          winnerId: winner.userId,
        },
      });
      await tx.raffle.update({ where: { id: raffleId }, data: { status: 'COMPLETED' } });
      return draw;
    });
  }

  findByRaffle(raffleId: string) {
    return this.prisma.draw.findUnique({ where: { raffleId } });
  }
}
