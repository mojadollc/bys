import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaModule } from '../common/prisma.module';
import { TrackingService } from './tracking.service';
import { TrackingController } from './tracking.controller';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [PrismaModule],
  controllers: [TrackingController],
  providers: [TrackingService, AdminOrSubAdminGuard, Reflector],
  exports: [TrackingService],
})
export class TrackingModule {}
