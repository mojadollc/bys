import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { AuditService, AuditContext } from '../admin/audit.service';

export interface EventDto {
  title: string;
  description: string;
  category?: string;
  status?: string;
  isFeatured?: boolean;
  imageUrl?: string;
  location: string;
  address?: string;
  date: string;
  time?: string;
  registrationUrl?: string;
}

@Injectable()
export class EventService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  listPublished() {
    return this.prisma.siteEvent.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ isFeatured: 'desc' }, { date: 'asc' }],
    });
  }

  listAll() {
    return this.prisma.siteEvent.findMany({ orderBy: [{ date: 'asc' }] });
  }

  async create(dto: EventDto, ctx: AuditContext) {
    const ev = await this.prisma.siteEvent.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: (dto.category ?? 'OTHER') as never,
        status: (dto.status ?? 'DRAFT') as never,
        isFeatured: dto.isFeatured ?? false,
        imageUrl: dto.imageUrl ?? '',
        location: dto.location,
        address: dto.address ?? '',
        date: new Date(dto.date),
        time: dto.time ?? '',
        registrationUrl: dto.registrationUrl ?? '',
      },
    });
    await this.audit.log(ctx, 'EVENT_CREATED', 'SiteEvent', ev.id, null, dto);
    return ev;
  }

  async update(id: string, dto: Partial<EventDto>, ctx: AuditContext) {
    const before = await this.prisma.siteEvent.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Event not found');
    const ev = await this.prisma.siteEvent.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.date && { date: new Date(dto.date) }),
        ...(dto.category && { category: dto.category as never }),
        ...(dto.status && { status: dto.status as never }),
      } as never,
    });
    await this.audit.log(ctx, 'EVENT_UPDATED', 'SiteEvent', id, before, dto);
    return ev;
  }

  async remove(id: string, ctx: AuditContext) {
    const before = await this.prisma.siteEvent.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Event not found');
    await this.prisma.siteEvent.delete({ where: { id } });
    await this.audit.log(ctx, 'EVENT_DELETED', 'SiteEvent', id, before, null);
    return { message: 'Event deleted' };
  }
}
