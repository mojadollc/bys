import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma.module';
import { RedisModule } from './common/redis.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { RaffleModule } from './raffle/raffle.module';
import { TicketModule } from './ticket/ticket.module';
import { UserModule } from './user/user.module';
import { DrawModule } from './draw/draw.module';
import { NotificationModule } from './notification/notification.module';
import { ReferralModule } from './referral/referral.module';
import { SlotModule } from './slot/slot.module';
import { OrderModule } from './order/order.module';
import { AdminModule } from './admin/admin.module';
import { ArenaModule } from './arena/arena.module';
import { PushModule } from './push/push.module';
import { EventModule } from './event/event.module';
import { SupportModule } from './support/support.module';
import { BlogModule } from './blog/blog.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { TrackingModule } from './tracking/tracking.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UserModule,
    RaffleModule,
    TicketModule,
    DrawModule,
    NotificationModule,
    ReferralModule,
    SlotModule,
    OrderModule,
    AdminModule,
    ArenaModule,
    PushModule,
    EventModule,
    SupportModule,
    BlogModule,
    AnalyticsModule,
    TrackingModule,
  ],
})
export class AppModule {}
