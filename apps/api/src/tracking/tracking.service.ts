import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

function detectDevice(ua: string): string {
  if (/mobile|android|iphone/i.test(ua)) return 'mobile';
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  return 'desktop';
}

@Injectable()
export class TrackingService {
  constructor(private prisma: PrismaService) {}

  // ── Upsert session (called on every event) ───────────────────────────────────

  async upsertSession(data: {
    visitorId: string;
    userId?: string;
    ip: string;
    ua: string;
    referrer: string;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
  }) {
    const device = detectDevice(data.ua);
    let country = '';
    let city = '';
    try {
      const geo = await fetch(`http://ip-api.com/json/${data.ip}?fields=country,city`)
        .then((r) => r.json()) as { country?: string; city?: string };
      country = geo.country ?? '';
      city = geo.city ?? '';
    } catch { /* best-effort */ }

    return (this.prisma as any).visitorSession.upsert({
      where: { id: data.visitorId },
      create: {
        id: data.visitorId,
        visitorId: data.visitorId,
        userId: data.userId,
        ip: data.ip,
        country,
        city,
        device,
        referrer: data.referrer,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        lastSeenAt: new Date(),
      },
      update: {
        userId: data.userId ?? undefined,
        lastSeenAt: new Date(),
        ip: data.ip,
        country: country || undefined,
        city: city || undefined,
      },
    });
  }

  // ── Record a visitor event ────────────────────────────────────────────────────

  async recordEvent(data: {
    visitorId: string;
    type: string;
    raffleId?: string;
    raffleTitle?: string;
    slotNumbers?: number[];
    metadata?: Record<string, unknown>;
  }) {
    // Ensure session exists (may have been created by upsertSession already)
    const session = await (this.prisma as any).visitorSession.findUnique({ where: { id: data.visitorId } });
    if (!session) return; // session not found — skip silently

    return (this.prisma as any).visitorEvent.create({
      data: {
        sessionId: data.visitorId,
        type: data.type as never,
        raffleId: data.raffleId,
        raffleTitle: data.raffleTitle,
        slotNumbers: data.slotNumbers ?? [],
        metadata: data.metadata ?? undefined,
      },
    });
  }

  // ── Capture a lead ────────────────────────────────────────────────────────────

  async captureLead(data: {
    visitorId: string;
    name: string;
    email?: string;
    phone?: string;
    raffleId?: string;
    raffleTitle?: string;
    slotNumbers?: number[];
    consentGiven: boolean;
    source?: string;
  }) {
    const session = await (this.prisma as any).visitorSession.findUnique({ where: { id: data.visitorId } });
    if (!session) return null;

    const lead = await (this.prisma as any).customerLead.create({
      data: {
        sessionId: data.visitorId,
        name: data.name,
        email: data.email ?? '',
        phone: data.phone ?? '',
        raffleId: data.raffleId,
        raffleTitle: data.raffleTitle,
        slotNumbers: data.slotNumbers ?? [],
        consentGiven: data.consentGiven,
        source: data.source ?? 'lead_form',
      },
    });

    // Also record a LEAD_CAPTURED event
    await this.recordEvent({ visitorId: data.visitorId, type: 'LEAD_CAPTURED', raffleId: data.raffleId, raffleTitle: data.raffleTitle });

    return lead;
  }

  // ── Mark lead as converted when purchase completes ───────────────────────────

  async markLeadConverted(visitorId: string, raffleId: string) {
    await (this.prisma as any).customerLead.updateMany({
      where: { sessionId: visitorId, raffleId, convertedAt: null },
      data: { convertedAt: new Date() },
    });
  }

  // ── Admin: funnel summary ─────────────────────────────────────────────────────

  async getFunnelSummary(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);

    const [sessions, byType, leads, abandoned, converted, topRaffles, recentLeads] = await Promise.all([
      (this.prisma as any).visitorSession.count({ where: { createdAt: { gte: since } } }),

      (this.prisma as any).visitorEvent.groupBy({
        by: ['type'],
        where: { createdAt: { gte: since } },
        _count: true,
      }),

      (this.prisma as any).customerLead.count({ where: { createdAt: { gte: since } } }),

      (this.prisma as any).customerLead.count({
        where: { createdAt: { gte: since }, convertedAt: null },
      }),

      (this.prisma as any).customerLead.count({
        where: { createdAt: { gte: since }, convertedAt: { not: null } },
      }),

      (this.prisma as any).visitorEvent.groupBy({
        by: ['raffleId', 'raffleTitle'],
        where: { createdAt: { gte: since }, type: 'RAFFLE_VIEW', raffleId: { not: null } },
        _count: true,
        orderBy: { _count: { type: 'desc' } },
        take: 10,
      }),

      (this.prisma as any).customerLead.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { session: { select: { country: true, device: true, utmSource: true } } },
      }),
    ]);

    const eventMap = Object.fromEntries((byType as Array<{ type: string; _count: number }>).map((r) => [r.type, r._count]));

    const recentLeadsTyped = recentLeads as Array<{
      id: string; name: string; email: string; phone: string;
      raffleId: string | null; raffleTitle: string | null;
      slotNumbers: number[]; consentGiven: boolean; source: string;
      convertedAt: Date | null; createdAt: Date;
      session: { country: string; device: string; utmSource: string } | null;
    }>;

    return {
      days,
      sessions,
      raffleViews:       eventMap['RAFFLE_VIEW']        ?? 0,
      slotChecks:        eventMap['SLOT_CHECKED']        ?? 0,
      checkoutStarts:    eventMap['CHECKOUT_STARTED']    ?? 0,
      checkoutAbandoned: eventMap['CHECKOUT_ABANDONED']  ?? 0,
      purchases:         eventMap['PURCHASE_COMPLETED']  ?? 0,
      leads,
      leadsAbandoned:    abandoned,
      leadsConverted:    converted,
      topRaffles: (topRaffles as Array<{ raffleId: string | null; raffleTitle: string | null; _count: number }>).map((r) => ({
        raffleId:    r.raffleId,
        raffleTitle: r.raffleTitle,
        views:       r._count,
      })),
      recentLeads: recentLeadsTyped,
    };
  }

  // ── Admin: per-visitor session list with full journey ──────────────────────

  async getSessionList(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);

    const sessions = await (this.prisma as any).visitorSession.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { lastSeenAt: 'desc' },
      take: 200,
      include: {
        events: { orderBy: { createdAt: 'asc' } },
        leads:  { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }) as Array<{
      id: string; visitorId: string; userId: string | null;
      ip: string; country: string; city: string; device: string;
      referrer: string; utmSource: string; utmMedium: string; utmCampaign: string;
      lastSeenAt: Date; createdAt: Date;
      events: Array<{ id: string; type: string; raffleId: string | null; raffleTitle: string | null; slotNumbers: number[]; metadata: unknown; createdAt: Date }>;
      leads:  Array<{ id: string; name: string; email: string; phone: string; raffleId: string | null; raffleTitle: string | null; slotNumbers: number[]; source: string; convertedAt: Date | null; createdAt: Date }>;
    }>;

    return sessions.map((s) => {
      const types = new Set(s.events.map((e) => e.type));
      const lead  = s.leads[0] ?? null;
      const lastEvent = s.events[s.events.length - 1];
      return {
        sessionId:   s.id,
        userId:      s.userId,
        country:     s.country,
        city:        s.city,
        device:      s.device,
        referrer:    s.referrer,
        utmSource:   s.utmSource,
        firstSeenAt: s.createdAt,
        lastSeenAt:  s.lastSeenAt,
        eventCount:  s.events.length,
        // Journey flags
        visitedHome:       types.has('PAGE_VIEW'),
        viewedRaffle:      types.has('RAFFLE_VIEW'),
        checkedSlots:      types.has('SLOT_CHECKED'),
        selectedSlot:      types.has('SLOT_SELECTED'),
        startedCheckout:   types.has('CHECKOUT_STARTED'),
        abandoned:         types.has('CHECKOUT_ABANDONED') && !types.has('PURCHASE_COMPLETED'),
        purchased:         types.has('PURCHASE_COMPLETED'),
        capturedLead:      types.has('LEAD_CAPTURED'),
        // Last raffle they interacted with
        lastRaffleId:    lastEvent?.raffleId ?? null,
        lastRaffleTitle: lastEvent?.raffleTitle ?? null,
        // All slot numbers they touched
        allSlots: [...new Set(s.events.flatMap((e) => e.slotNumbers))],
        // Events timeline
        events: s.events.map((e) => ({
          type:        e.type,
          raffleTitle: e.raffleTitle,
          slotNumbers: e.slotNumbers,
          metadata:    e.metadata,
          at:          e.createdAt,
        })),
        // Lead info if captured
        lead: lead ? {
          name:        lead.name,
          email:       lead.email,
          phone:       lead.phone,
          source:      lead.source,
          convertedAt: lead.convertedAt,
        } : null,
      };
    });
  }

  async getAbandonedCheckouts(days = 30) {
    const since = new Date(Date.now() - days * 86_400_000);

    // Sessions that had CHECKOUT_STARTED but no PURCHASE_COMPLETED
    const started = await (this.prisma as any).visitorEvent.findMany({
      where: { type: 'CHECKOUT_STARTED', createdAt: { gte: since } },
      select: { sessionId: true, raffleId: true, raffleTitle: true, slotNumbers: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }) as Array<{ sessionId: string; raffleId: string | null; raffleTitle: string | null; slotNumbers: number[]; createdAt: Date }>;

    const completedSessions = new Set(
      ((await (this.prisma as any).visitorEvent.findMany({
        where: { type: 'PURCHASE_COMPLETED', createdAt: { gte: since } },
        select: { sessionId: true },
      })) as Array<{ sessionId: string }>).map((e) => e.sessionId),
    );

    const abandonedSessionIds = [...new Set(
      started.filter((e) => !completedSessions.has(e.sessionId)).map((e) => e.sessionId),
    )];

    const sessions = await (this.prisma as any).visitorSession.findMany({
      where: { id: { in: abandonedSessionIds } },
      include: {
        leads: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }) as Array<{ id: string; country: string; device: string; leads: Array<{ name: string; email: string; phone: string }> }>;

    const sessionMap = new Map(sessions.map((s) => [s.id, s]));

    return started
      .filter((e) => !completedSessions.has(e.sessionId))
      .map((e) => {
        const session = sessionMap.get(e.sessionId);
        const lead = session?.leads?.[0];
        return {
          sessionId:   e.sessionId,
          raffleId:    e.raffleId,
          raffleTitle: e.raffleTitle,
          slotNumbers: e.slotNumbers,
          abandonedAt: e.createdAt,
          country:     session?.country ?? '',
          device:      session?.device ?? '',
          lead: lead ? {
            name:  lead.name,
            email: lead.email,
            phone: lead.phone,
          } : null,
        };
      });
  }
}
