import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ReferralService } from './referral.service';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';

@ApiTags('referrals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('referrals')
export class ReferralController {
  constructor(private readonly referralService: ReferralService) {}

  @Get('my') getMyReferrals(@CurrentUser() user: { id: string }) {
    return this.referralService.getMyReferrals(user.id);
  }

  @Get('rewards') getMyRewards(@CurrentUser() user: { id: string }) {
    return this.referralService.getMyRewards(user.id);
  }

  @Get('rewards/summary') getRewardSummary(@CurrentUser() user: { id: string }) {
    return this.referralService.getRewardSummary(user.id);
  }
}
