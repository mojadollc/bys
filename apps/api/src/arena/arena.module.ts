import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma.module';
import { AdminModule } from '../admin/admin.module';
import { NotificationModule } from '../notification/notification.module';
import { ArenaService } from './arena.service';
import { ArenaController, ArenaUserController, ArenaAdminController } from './arena.controller';

@Module({
  imports: [PrismaModule, AdminModule, NotificationModule],
  controllers: [ArenaController, ArenaUserController, ArenaAdminController],
  providers: [ArenaService],
  exports: [ArenaService],
})
export class ArenaModule {}
