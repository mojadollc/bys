import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { IsString, IsInt, IsNumber, IsOptional, IsBoolean, IsIn, Min, IsPositive } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma.service';

export class CreateDiscountDto {
  @ApiPropertyOptional() @IsOptional() @IsString() raffleId?: string;
  @ApiProperty() @IsInt() @Min(2) minTickets!: number;
  @ApiProperty({ enum: ['FIXED', 'PERCENT'] }) @IsIn(['FIXED', 'PERCENT']) discountType!: 'FIXED' | 'PERCENT';
  @ApiProperty() @IsNumber() @IsPositive() discountValue!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() label?: string;
}

export class UpdateDiscountDto {
  @ApiPropertyOptional() @IsOptional() @IsString() raffleId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(2) minTickets?: number;
  @ApiPropertyOptional({ enum: ['FIXED', 'PERCENT'] }) @IsOptional() @IsIn(['FIXED', 'PERCENT']) discountType?: 'FIXED' | 'PERCENT';
  @ApiPropertyOptional() @IsOptional() @IsNumber() @IsPositive() discountValue?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() label?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

@Injectable()
export class DiscountService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.multiTicketDiscount.findMany({
      include: { raffle: { select: { id: true, title: true } } },
      orderBy: [{ isActive: 'desc' }, { minTickets: 'asc' }],
    });
  }

  findByRaffle(raffleId: string) {
    return this.prisma.multiTicketDiscount.findMany({
      where: { isActive: true, OR: [{ raffleId }, { raffleId: null }] },
      include: { raffle: { select: { id: true, title: true } } },
      orderBy: [{ raffleId: 'desc' }, { minTickets: 'asc' }],
    });
  }

  async create(dto: CreateDiscountDto) {
    if (dto.discountType === 'PERCENT' && dto.discountValue > 100)
      throw new BadRequestException('Percentage discount cannot exceed 100%');
    return this.prisma.multiTicketDiscount.create({
      data: {
        raffleId:      dto.raffleId ?? null,
        minTickets:    dto.minTickets,
        discountType:  dto.discountType,
        discountValue: dto.discountValue,
        label:         dto.label ?? '',
      },
      include: { raffle: { select: { id: true, title: true } } },
    });
  }

  async update(id: string, dto: UpdateDiscountDto) {
    const existing = await this.prisma.multiTicketDiscount.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Discount rule not found');
    const type  = dto.discountType  ?? existing.discountType;
    const value = dto.discountValue ?? Number(existing.discountValue);
    if (type === 'PERCENT' && value > 100)
      throw new BadRequestException('Percentage discount cannot exceed 100%');
    return this.prisma.multiTicketDiscount.update({
      where: { id },
      data: {
        ...('raffleId'      in dto && { raffleId:      dto.raffleId ?? null }),
        ...(dto.minTickets    !== undefined && { minTickets:    dto.minTickets }),
        ...(dto.discountType  !== undefined && { discountType:  dto.discountType }),
        ...(dto.discountValue !== undefined && { discountValue: dto.discountValue }),
        ...(dto.label         !== undefined && { label:         dto.label }),
        ...(dto.isActive      !== undefined && { isActive:      dto.isActive }),
      },
      include: { raffle: { select: { id: true, title: true } } },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.multiTicketDiscount.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Discount rule not found');
    await this.prisma.multiTicketDiscount.delete({ where: { id } });
    return { message: 'Discount rule deleted' };
  }

  /**
   * Called by OrderService — finds the best active discount for a given
   * raffle + ticket count and returns the discount amount in cents.
   */
  async calcDiscount(raffleId: string, ticketCount: number, subtotalCents: number): Promise<number> {
    if (ticketCount < 2) return 0;

    // Fetch all active rules that apply: raffle-specific first, then global
    const rules = await this.prisma.multiTicketDiscount.findMany({
      where: {
        isActive: true,
        minTickets: { lte: ticketCount },
        OR: [{ raffleId }, { raffleId: null }],
      },
      orderBy: [
        { raffleId: 'desc' },  // raffle-specific wins over global
        { minTickets: 'desc' }, // highest threshold wins
      ],
    });

    if (!rules.length) return 0;

    // Pick the best rule: raffle-specific > global, then highest minTickets
    const best = rules[0];
    const value = Number(best.discountValue);
    // Discount applies only to the qualifying `minTickets` portion, not the full subtotal
    const pricePerTicket = subtotalCents / ticketCount;
    const qualifyingCents = Math.round(pricePerTicket * best.minTickets);

    if (best.discountType === 'FIXED') {
      return Math.min(Math.round(value * 100), qualifyingCents);
    } else {
      return Math.min(Math.round(qualifyingCents * (value / 100)), qualifyingCents);
    }
  }
}
