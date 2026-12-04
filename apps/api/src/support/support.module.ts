import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SupportService } from './support.service';
import { SupportController } from './support.controller';
import { PrismaModule } from '../common/prisma.module';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [PrismaModule],
  controllers: [SupportController],
  providers: [SupportService, AdminOrSubAdminGuard, Reflector],
  exports: [SupportService],
})
export class SupportModule {}
