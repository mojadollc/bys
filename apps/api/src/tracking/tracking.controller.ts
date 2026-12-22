import {
  Controller, Post, Get, Body, Query, Req, HttpCode, UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { TrackingService } from './tracking.service';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

function getIp(req: Request): string {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
    req.socket.remoteAddress ??
    ''
  );
}

@ApiTags('tracking')
@Controller('tracking')
export class TrackingController {
  constructor(private svc: TrackingService) {}

  /** Called by the frontend on every meaningful user action — no auth required */
  @Post('event')
  @HttpCode(204)
  async trackEvent(
    @Body() body: {
      visitorId: string;
      userId?: string;
      type: string;
      raffleId?: string;
      raffleTitle?: string;
      slotNumbers?: number[];
      metadata?: Record<string, unknown>;
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
    },
    @Req() req: Request,
  ) {
    if (!body.visitorId || !body.type) return;
    const ip = getIp(req);
    const ua = (req.headers['user-agent'] as string) ?? '';

    // Fire-and-forget — never block the caller
    this.svc.upsertSession({
      visitorId:   body.visitorId,
      userId:      body.userId,
      ip,
      ua,
      referrer:    body.referrer    ?? '',
      utmSource:   body.utmSource   ?? '',
      utmMedium:   body.utmMedium   ?? '',
      utmCampaign: body.utmCampaign ?? '',
    }).then(() =>
      this.svc.recordEvent({
        visitorId:   body.visitorId,
        type:        body.type,
        raffleId:    body.raffleId,
        raffleTitle: body.raffleTitle,
        slotNumbers: body.slotNumbers,
        metadata:    body.metadata,
      }),
    ).catch(() => null);
  }

  /** Lead capture form submission — no auth required */
  @Post('lead')
  @HttpCode(201)
  async captureLead(
    @Body() body: {
      visitorId: string;
      name: string;
      email?: string;
      phone?: string;
      raffleId?: string;
      raffleTitle?: string;
      slotNumbers?: number[];
      consentGiven: boolean;
      source?: string;
    },
    @Req() req: Request,
  ) {
    if (!body.visitorId || !body.name) return { ok: false };
    const ip = getIp(req);
    const ua = (req.headers['user-agent'] as string) ?? '';

    // Ensure session exists before creating lead
    await this.svc.upsertSession({
      visitorId: body.visitorId,
      ip,
      ua,
      referrer: '',
      utmSource: '',
      utmMedium: '',
      utmCampaign: '',
    });

    await this.svc.captureLead(body);
    return { ok: true };
  }

  /** Admin: funnel summary */
  @Get('funnel')
  @UseGuards(AdminOrSubAdminGuard)
  getFunnel(@Query('days') days?: string) {
    return this.svc.getFunnelSummary(days ? Math.min(+days, 365) : 30);
  }

  /** Admin: abandoned checkouts */
  @Get('abandoned')
  @UseGuards(AdminOrSubAdminGuard)
  getAbandoned(@Query('days') days?: string) {
    return this.svc.getAbandonedCheckouts(days ? Math.min(+days, 365) : 30);
  }

  /** Admin: per-visitor session list with full journey */
  @Get('sessions')
  @UseGuards(AdminOrSubAdminGuard)
  getSessions(@Query('days') days?: string) {
    return this.svc.getSessionList(days ? Math.min(+days, 365) : 30);
  }
}
