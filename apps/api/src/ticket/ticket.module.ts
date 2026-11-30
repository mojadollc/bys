import { Module } from '@nestjs/common';
import { TicketController } from './ticket.controller';
import { TicketService } from './ticket.service';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../common/prisma.module';
import { RedisModule } from '../common/redis.module';

@Module({
  imports: [AuthModule, PrismaModule, RedisModule],
  controllers: [TicketController],
  providers: [TicketService],
})
export class TicketModule {}
