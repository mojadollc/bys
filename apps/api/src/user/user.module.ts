import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../common/prisma.module';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [UserController],
  providers: [UserService, AdminOrSubAdminGuard, Reflector],
  exports: [UserService],
})
export class UserModule {}
