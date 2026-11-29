import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateRaffleDto, UpdateRaffleDto } from './raffle.dto';

@Injectable()
export class RaffleService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.raffle.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const raffle = await this.prisma.raffle.findUnique({ where: { id } });
    if (!raffle) throw new NotFoundException(`Raffle ${id} not found`);
    return raffle;
  }

  create(dto: CreateRaffleDto) {
    const { status, drawDate, ...rest } = dto;
    return this.prisma.raffle.create({
      data: {
        ...rest,
        drawDate: new Date(drawDate),
        ...(status && { status: status as never }),
      },
    });
  }

  async update(id: string, dto: UpdateRaffleDto) {
    await this.findOne(id);
    const { status, drawDate, ...rest } = dto;
    return this.prisma.raffle.update({
      where: { id },
      data: {
        ...rest,
        ...(drawDate && { drawDate: new Date(drawDate) }),
        ...(status && { status: status as never }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.raffle.delete({ where: { id } });
  }
}
