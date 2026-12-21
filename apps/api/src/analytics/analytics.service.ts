import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getPublicStats() {
    const [members, tickets] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.ticket.count({ where: { status: 'PAID' } }),
    ]);
    return { members, tickets };
  }

  async record(data: {
    path: string;
    ip: string;
    country: string;
    city: string;
    device: string;
    referrer: string;
  }) {
    // Fire-and-forget — never throw back to the caller
    this.prisma.$executeRaw`
      INSERT INTO page_views (id, path, country, city, device, referrer, ip, "createdAt")
      VALUES (gen_random_uuid(), ${data.path}, ${data.country}, ${data.city}, ${data.device}, ${data.referrer}, ${data.ip}, NOW())
    `.catch(() => null);
  }

  async getSummary(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);

    const [totalRows, byCountry, byPage, byDevice, byDay] = await Promise.all([
      this.prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*)::bigint AS count FROM page_views WHERE "createdAt" >= ${since}
      `,
      this.prisma.$queryRaw<Array<{ country: string; count: bigint }>>`
        SELECT COALESCE(NULLIF(country,''),'Unknown') AS country, COUNT(*)::bigint AS count
        FROM page_views WHERE "createdAt" >= ${since}
        GROUP BY 1 ORDER BY count DESC LIMIT 20
      `,
      this.prisma.$queryRaw<Array<{ path: string; count: bigint }>>`
        SELECT path, COUNT(*)::bigint AS count
        FROM page_views WHERE "createdAt" >= ${since}
        GROUP BY path ORDER BY count DESC LIMIT 20
      `,
      this.prisma.$queryRaw<Array<{ device: string; count: bigint }>>`
        SELECT COALESCE(NULLIF(device,''),'unknown') AS device, COUNT(*)::bigint AS count
        FROM page_views WHERE "createdAt" >= ${since}
        GROUP BY 1 ORDER BY count DESC
      `,
      this.prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
        SELECT DATE("createdAt")::text AS day, COUNT(*)::bigint AS count
        FROM page_views WHERE "createdAt" >= ${since}
        GROUP BY day ORDER BY day ASC
      `,
    ]);

    return {
      total:     Number(totalRows[0]?.count ?? 0),
      days,
      byCountry: byCountry.map((r) => ({ country: r.country, count: Number(r.count) })),
      byPage:    byPage.map((r) => ({ path: r.path, count: Number(r.count) })),
      byDevice:  byDevice.map((r) => ({ device: r.device, count: Number(r.count) })),
      byDay:     byDay.map((r) => ({ day: r.day, count: Number(r.count) })),
    };
  }
}
