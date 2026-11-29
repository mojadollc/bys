import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaModule } from '../common/prisma.module';
import { RedisModule } from '../common/redis.module';
import { NotificationModule } from '../notification/notification.module';
import { AdminModule } from '../admin/admin.module';
import { MockPaymentProvider } from '../payment/mock-payment.provider';
import { PAYMENT_PROVIDER } from '../payment/payment-provider.interface';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, RedisModule, NotificationModule, AdminModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    { provide: PAYMENT_PROVIDER, useClass: MockPaymentProvider },
  ],
  exports: [OrderService],
})
export class OrderModule {}
