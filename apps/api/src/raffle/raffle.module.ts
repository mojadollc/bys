import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RaffleController } from './raffle.controller';
import { RaffleService } from './raffle.service';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../common/prisma.module';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [RaffleController],
  providers: [RaffleService, AdminOrSubAdminGuard, Reflector],
})
export class RaffleModule {}
