import {
  Injectable, NotFoundException, ConflictException,
  Controller, Get, Post, Patch, Delete, Param, Body, Req, Res, UseGuards,
} from '@nestjs/common';
import { IsString, IsOptional, IsBoolean, IsUrl, Matches } from 'class-validator';
import { ApiTags, ApiProperty, ApiPropertyOptional, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { PrismaService } from '../common/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

export class CreateShortLinkDto {
  @ApiProperty({ example: 'summer-draw' })
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug must be lowercase letters, numbers, and hyphens only' })
  slug!: string;

  @ApiProperty({ example: 'https://myluckywheels.com/raffle/abc123' })
  @IsString()
  destination!: string;

  @ApiPropertyOptional({ example: 'Summer Draw 2025' })
  @IsOptional() @IsString()
  title?: string;
}

export class UpdateShortLinkDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug must be lowercase letters, numbers, and hyphens only' })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  destination?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  isActive?: boolean;
}

@Injectable()
export class ShortLinkService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.shortLink.findMany({
      include: { createdBy: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.shortLink.findUnique({ where: { slug } });
  }

  async create(dto: CreateShortLinkDto, userId: string) {
    const existing = await this.prisma.shortLink.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException(`Slug "${dto.slug}" is already taken`);
    return this.prisma.shortLink.create({
      data: { slug: dto.slug, destination: dto.destination, title: dto.title ?? '', createdById: userId },
      include: { createdBy: { select: { id: true, name: true, email: true } } },
    });
  }

  async update(id: string, dto: UpdateShortLinkDto) {
    const link = await this.prisma.shortLink.findUnique({ where: { id } });
    if (!link) throw new NotFoundException('Short link not found');
    if (dto.slug && dto.slug !== link.slug) {
      const conflict = await this.prisma.shortLink.findUnique({ where: { slug: dto.slug } });
      if (conflict) throw new ConflictException(`Slug "${dto.slug}" is already taken`);
    }
    return this.prisma.shortLink.update({
      where: { id },
      data: { ...dto },
      include: { createdBy: { select: { id: true, name: true, email: true } } },
    });
  }

  async remove(id: string) {
    const link = await this.prisma.shortLink.findUnique({ where: { id } });
    if (!link) throw new NotFoundException('Short link not found');
    await this.prisma.shortLink.delete({ where: { id } });
    return { message: 'Deleted' };
  }

  async resolve(slug: string): Promise<{ destination: string } | null> {
    const link = await this.prisma.shortLink.findUnique({ where: { slug } });
    if (!link || !link.isActive) return null;
    this.prisma.shortLink.update({ where: { id: link.id }, data: { clicks: { increment: 1 } } }).catch(() => {});
    return { destination: link.destination };
  }

  async redirect(slug: string, res: Response) {
    const link = await this.prisma.shortLink.findUnique({ where: { slug } });
    if (!link || !link.isActive) {
      res.status(404).send('Link not found');
      return;
    }
    // Increment click count (fire-and-forget)
    this.prisma.shortLink.update({ where: { id: link.id }, data: { clicks: { increment: 1 } } }).catch(() => {});
    res.redirect(301, link.destination);
  }
}

// ── Public resolve endpoint (called by Next.js SSR) ─────────────────────────

@ApiTags('short-links')
@Controller('admin/short-links/resolve')
export class ShortLinkResolveController {
  constructor(private svc: ShortLinkService) {}

  @Get(':slug')
  async resolve(@Param('slug') slug: string) {
    const result = await this.svc.resolve(slug);
    if (!result) throw new NotFoundException('Short link not found or inactive');
    return result;
  }
}

// ── Admin CRUD controller ─────────────────────────────────────────────────────

@ApiTags('short-links')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'SUB_ADMIN')
@Controller('admin/short-links')
export class ShortLinkAdminController {
  constructor(private svc: ShortLinkService) {}

  @Get()
  findAll() { return this.svc.findAll(); }

  @Post()
  create(@Body() dto: CreateShortLinkDto, @Req() req: any) {
    return this.svc.create(dto, req.user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateShortLinkDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id); }
}

// ── Public redirect controller ────────────────────────────────────────────────

@ApiTags('short-links')
@Controller('s')
export class ShortLinkRedirectController {
  constructor(private svc: ShortLinkService) {}

  @Get(':slug')
  redirect(@Param('slug') slug: string, @Res() res: Response) {
    return this.svc.redirect(slug, res);
  }
}
