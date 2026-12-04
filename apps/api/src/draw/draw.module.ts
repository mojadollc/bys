import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DrawController } from './draw.controller';
import { DrawService } from './draw.service';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../common/prisma.module';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [DrawController],
  providers: [DrawService, AdminOrSubAdminGuard, Reflector],
})
export class DrawModule {}
