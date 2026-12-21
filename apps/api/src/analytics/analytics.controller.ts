import { Controller, Post, Get, Body, Query, Req, HttpCode, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AnalyticsService } from './analytics.service';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

function detectDevice(ua: string): string {
  if (/mobile|android|iphone|ipad|tablet/i.test(ua)) {
    return /ipad|tablet/i.test(ua) ? 'tablet' : 'mobile';
  }
  return 'desktop';
}

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private svc: AnalyticsService) {}

  /** Called by the web frontend on every page load — no auth required */
  @Post('track')
  @HttpCode(204)
  track(
    @Body() body: { path?: string; referrer?: string },
    @Req() req: Request,
  ) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
      req.socket.remoteAddress ??
      '';
    const ua = (req.headers['user-agent'] as string) ?? '';
    const device = detectDevice(ua);

    // Geo lookup via ip-api (free, no key needed, best-effort)
    const path = body.path ?? '/';
    const referrer = body.referrer ?? '';

    fetch(`http://ip-api.com/json/${ip}?fields=country,city`)
      .then((r) => r.json() as Promise<{ country?: string; city?: string }>)
      .then(({ country = '', city = '' }) =>
        this.svc.record({ path, ip, country, city, device, referrer }),
      )
      .catch(() => this.svc.record({ path, ip, country: '', city: '', device, referrer }));

    return;
  }

  /** Public live stats — member count, ticket count. No auth required. */
  @Get('public-stats')
  getPublicStats() {
    return this.svc.getPublicStats();
  }

  /** Admin-only summary */
  @Get('summary')
  @UseGuards(AdminOrSubAdminGuard)
  getSummary(@Query('days') days?: string) {
    return this.svc.getSummary(days ? Math.min(+days, 365) : 30);
  }
}
