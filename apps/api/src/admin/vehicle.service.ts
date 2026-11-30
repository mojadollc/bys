import { Injectable, NotFoundException } from '@nestjs/common';
import { IsString, IsInt, IsPositive, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from '../admin/audit.service';

export class CreateVehicleDto {
  @ApiProperty() @IsString() make!: string;
  @ApiProperty() @IsString() model!: string;
  @ApiProperty() @IsInt() @IsPositive() year!: number;
  @ApiProperty() @IsString() trim!: string;
  @ApiProperty() @IsString() condition!: string;
  @ApiProperty() @IsInt() @IsPositive() priceCents!: number;
  @ApiProperty() @IsString() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() imageUrls?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() raffleId?: string;
}

export class UpdateVehicleDto {
  @ApiPropertyOptional() @IsOptional() @IsString() make?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() model?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() year?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() trim?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() condition?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() priceCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() imageUrls?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() raffleId?: string;
}

@Injectable()
export class VehicleService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  findAll(activeOnly = true) {
    return this.prisma.vehicle.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { raffle: { select: { ticketPrice: true } } },
    });
  }

  async findOne(id: string) {
    const v = await this.prisma.vehicle.findUnique({
      where: { id },
      include: { raffle: { select: { ticketPrice: true } } },
    });
    if (!v) throw new NotFoundException('Vehicle not found');
    return v;
  }

  async create(dto: CreateVehicleDto, ctx: AuditContext) {
    const v = await this.prisma.vehicle.create({ data: { ...dto, condition: dto.condition as never } });
    await this.audit.log(ctx, 'VEHICLE_CREATED', 'Vehicle', v.id, null, v);
    return v;
  }

  async update(id: string, dto: UpdateVehicleDto, ctx: AuditContext) {
    const before = await this.findOne(id);
    const { condition, ...rest } = dto;
    const after = await this.prisma.vehicle.update({
      where: { id },
      data: { ...rest, ...(condition && { condition: condition as never }) },
    });
    await this.audit.log(ctx, 'VEHICLE_UPDATED', 'Vehicle', id, before, after);
    return after;
  }

  async remove(id: string, ctx: AuditContext) {
    const before = await this.findOne(id);
    await this.prisma.vehicle.delete({ where: { id } });
    await this.audit.log(ctx, 'VEHICLE_DELETED', 'Vehicle', id, before, null);
    return { message: 'Vehicle deleted' };
  }
}
