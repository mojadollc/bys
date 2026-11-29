import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '../common/prisma.module';
import { NotificationModule } from '../notification/notification.module';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { VehicleService } from './vehicle.service';
import { CampaignService } from './campaign.service';
import { FraudService } from './fraud.service';
import { ReferralLinkService } from './referral-link.service';
import { AdminController } from './admin.controller';
import { VehicleController, CampaignController } from './public.controller';
import { ReferralLinkController } from './referral-link.controller';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, NotificationModule],
  controllers: [AdminController, VehicleController, CampaignController, ReferralLinkController],
  providers: [AdminService, AuditService, VehicleService, CampaignService, FraudService, ReferralLinkService],
  exports: [AuditService, FraudService, ReferralLinkService],
})
export class AdminModule {}
