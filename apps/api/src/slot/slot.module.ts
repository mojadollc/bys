import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SlotController } from './slot.controller';
import { SlotService } from './slot.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ScheduleModule.forRoot(), AuthModule],
  controllers: [SlotController],
  providers: [SlotService],
  exports: [SlotService],
})
export class SlotModule {}
