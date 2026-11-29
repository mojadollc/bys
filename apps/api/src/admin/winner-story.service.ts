import { Injectable, NotFoundException } from '@nestjs/common';
import { IsString, IsBoolean, IsInt, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from './audit.service';

export class CreateWinnerStoryDto {
  @ApiProperty() @IsString() winnerName!: string;
  @ApiProperty() @IsString() carName!: string;
  @ApiProperty() @IsString() imageUrl!: string;
  @ApiProperty() @IsString() quote!: string;
  @ApiProperty() @IsString() raffleTitle!: string;
  @ApiProperty() @IsDateString() drawnAt!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublished?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
}

export class UpdateWinnerStoryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() winnerName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() carName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() quote?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() raffleTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() drawnAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublished?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
}

@Injectable()
export class WinnerStoryService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  findAll(publishedOnly = false) {
    return this.prisma.winnerStory.findMany({
      where: publishedOnly ? { isPublished: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { drawnAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const s = await this.prisma.winnerStory.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Winner story not found');
    return s;
  }

  async create(dto: CreateWinnerStoryDto, ctx: AuditContext) {
    const s = await this.prisma.winnerStory.create({
      data: { ...dto, drawnAt: new Date(dto.drawnAt) },
    });
    await this.audit.log(ctx, 'CAMPAIGN_CREATED', 'WinnerStory', s.id, null, s);
    return s;
  }

  async update(id: string, dto: UpdateWinnerStoryDto, ctx: AuditContext) {
    const before = await this.findOne(id);
    const { drawnAt, ...rest } = dto;
    const after = await this.prisma.winnerStory.update({
      where: { id },
      data: { ...rest, ...(drawnAt && { drawnAt: new Date(drawnAt) }) },
    });
    await this.audit.log(ctx, 'CAMPAIGN_UPDATED', 'WinnerStory', id, before, after);
    return after;
  }

  async remove(id: string, ctx: AuditContext) {
    const before = await this.findOne(id);
    await this.prisma.winnerStory.delete({ where: { id } });
    await this.audit.log(ctx, 'CAMPAIGN_DELETED', 'WinnerStory', id, before, null);
    return { message: 'Deleted' };
  }
}
