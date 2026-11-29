import { Module } from '@nestjs/common';
import { PrismaModule } from '../common/prisma.module';
import { AdminModule } from '../admin/admin.module';
import { EventService } from './event.service';
import { EventController, AdminEventController } from './event.controller';

@Module({
  imports: [PrismaModule, AdminModule],
  controllers: [EventController, AdminEventController],
  providers: [EventService],
})
export class EventModule {}
