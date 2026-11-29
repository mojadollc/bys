import { Controller, Get, Post, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';
import { ReferralLinkService } from '../admin/referral-link.service';

@ApiTags('referral-links')
@Controller('referral-links')
export class ReferralLinkController {
  constructor(private service: ReferralLinkService) {}

  /** Get (or create) the caller's referral link with QR code */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getMyLink(@CurrentUser() user: { id: string }, @Req() req: Request) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return this.service.getOrCreate(user.id, baseUrl);
  }

  /** Attribution: record a click and return the referral code to pre-fill on register */
  @Get('click/:slug')
  recordClick(@Param('slug') slug: string) {
    return this.service.recordClick(slug);
  }
}
