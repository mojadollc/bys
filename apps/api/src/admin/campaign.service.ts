import { Injectable, NotFoundException } from '@nestjs/common';
import { IsString, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from '../admin/audit.service';

export class CreateCampaignDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() subtitle!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() imageUrl!: string;
  @ApiProperty() @IsString() ctaLabel!: string;
  @ApiProperty() @IsString() ctaHref!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() badge?: string;
}

export class UpdateCampaignDto {
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() subtitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ctaLabel?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ctaHref?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() badge?: string;
}

@Injectable()
export class CampaignService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  findAll(activeOnly = false) {
    return this.prisma.campaign.findMany({
      where: activeOnly ? { status: 'ACTIVE' } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const c = await this.prisma.campaign.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Campaign not found');
    return c;
  }

  async create(dto: CreateCampaignDto, ctx: AuditContext) {
    const c = await this.prisma.campaign.create({
      data: { ...dto, status: (dto.status ?? 'DRAFT') as never, endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined },
    });
    await this.audit.log(ctx, 'CAMPAIGN_CREATED', 'Campaign', c.id, null, c);
    return c;
  }

  async update(id: string, dto: UpdateCampaignDto, ctx: AuditContext) {
    const before = await this.findOne(id);
    const { status, endsAt, ...rest } = dto;
    const after = await this.prisma.campaign.update({
      where: { id },
      data: {
        ...rest,
        ...(status && { status: status as never }),
        ...(endsAt && { endsAt: new Date(endsAt) }),
      },
    });
    await this.audit.log(ctx, 'CAMPAIGN_UPDATED', 'Campaign', id, before, after);
    return after;
  }

  async remove(id: string, ctx: AuditContext) {
    const before = await this.findOne(id);
    await this.prisma.campaign.delete({ where: { id } });
    await this.audit.log(ctx, 'CAMPAIGN_DELETED', 'Campaign', id, before, null);
    return { message: 'Campaign deleted' };
  }
}
