import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { Reflector } from '@nestjs/core';
import { PrismaModule } from '../common/prisma.module';
import { NotificationModule } from '../notification/notification.module';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { VehicleService } from './vehicle.service';
import { CampaignService } from './campaign.service';
import { WinnerStoryService } from './winner-story.service';
import { FraudService } from './fraud.service';
import { ReferralLinkService } from './referral-link.service';
import { AdminController, SubAdminMeController } from './admin.controller';
import { VehicleController, CampaignController, WinnerStoryController } from './public.controller';
import { ReferralLinkController } from './referral-link.controller';
import { ShortLinkService, ShortLinkAdminController, ShortLinkRedirectController, ShortLinkResolveController } from './short-link.service';
import { R2Service } from '../common/r2.service';
import { FirebaseService } from '../common/firebase.service';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, NotificationModule],
  controllers: [AdminController, SubAdminMeController, VehicleController, CampaignController, WinnerStoryController, ReferralLinkController, ShortLinkAdminController, ShortLinkRedirectController, ShortLinkResolveController],
  providers: [AdminService, AuditService, VehicleService, CampaignService, WinnerStoryService, FraudService, ReferralLinkService, ShortLinkService, R2Service, FirebaseService, AdminOrSubAdminGuard, Reflector],
  exports: [AuditService, FraudService, ReferralLinkService, R2Service, AdminOrSubAdminGuard],
})
export class AdminModule {}
