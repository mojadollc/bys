import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async record(data: {
    path: string;
    ip: string;
    country: string;
    city: string;
    device: string;
    referrer: string;
  }) {
    // Fire-and-forget — never throw back to the caller
    this.prisma.pageView.create({ data }).catch(() => null);
  }

  async getSummary(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);

    const [total, byCountry, byPage, byDevice, byDay] = await Promise.all([
      this.prisma.pageView.count({ where: { createdAt: { gte: since } } }),

      this.prisma.pageView.groupBy({
        by: ['country'],
        where: { createdAt: { gte: since } },
        _count: true,
        orderBy: { _count: { country: 'desc' } },
        take: 20,
      }),

      this.prisma.pageView.groupBy({
        by: ['path'],
        where: { createdAt: { gte: since } },
        _count: true,
        orderBy: { _count: { path: 'desc' } },
        take: 20,
      }),

      this.prisma.pageView.groupBy({
        by: ['device'],
        where: { createdAt: { gte: since } },
        _count: true,
        orderBy: { _count: { device: 'desc' } },
      }),

      // Daily counts for the sparkline
      this.prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
        SELECT DATE("createdAt")::text AS day, COUNT(*)::bigint AS count
        FROM page_views
        WHERE "createdAt" >= ${since}
        GROUP BY day
        ORDER BY day ASC
      `,
    ]);

    return {
      total,
      days,
      byCountry: byCountry.map((r) => ({ country: r.country || 'Unknown', count: r._count })),
      byPage:    byPage.map((r) => ({ path: r.path, count: r._count })),
      byDevice:  byDevice.map((r) => ({ device: r.device || 'unknown', count: r._count })),
      byDay:     byDay.map((r) => ({ day: r.day, count: Number(r.count) })),
    };
  }
}
