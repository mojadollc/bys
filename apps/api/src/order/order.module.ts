import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaModule } from '../common/prisma.module';
import { RedisModule } from '../common/redis.module';
import { NotificationModule } from '../notification/notification.module';
import { AdminModule } from '../admin/admin.module';
import { MockPaymentProvider } from '../payment/mock-payment.provider';
import { HitPayProvider } from '../payment/hitpay.provider';
import { PAYMENT_PROVIDER } from '../payment/payment-provider.interface';
import { EmailService } from '../common/email.service';

@Module({
  imports: [ScheduleModule.forRoot(), ConfigModule, PrismaModule, RedisModule, NotificationModule, AdminModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    EmailService,
    MockPaymentProvider,
    HitPayProvider,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: (config: ConfigService, mock: MockPaymentProvider, hitpay: HitPayProvider) => {
        const provider = config.get<string>('PAYMENT_PROVIDER', 'mock');
        if (provider === 'hitpay') return hitpay;
        return mock;
      },
      inject: [ConfigService, MockPaymentProvider, HitPayProvider],
    },
  ],
  exports: [OrderService],
})
export class OrderModule {}
