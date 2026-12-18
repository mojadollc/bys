import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { DiscountService } from './discount.service';
import { PrismaModule } from '../common/prisma.module';
import { RedisModule } from '../common/redis.module';
import { NotificationModule } from '../notification/notification.module';
import { AdminModule } from '../admin/admin.module';
import { MockPaymentProvider } from '../payment/mock-payment.provider';
import { HitPayProvider } from '../payment/hitpay.provider';
import { XenditProvider } from '../payment/xendit.provider';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payment/payment-provider.interface';
import { EmailService } from '../common/email.service';
import { FirebaseService } from '../common/firebase.service';

@Module({
  imports: [ScheduleModule.forRoot(), ConfigModule, PrismaModule, RedisModule, NotificationModule, AdminModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    DiscountService,
    EmailService,
    FirebaseService,
    MockPaymentProvider,
    HitPayProvider,
    XenditProvider,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: (mock: MockPaymentProvider, hitpay: HitPayProvider, xendit: XenditProvider) => {
        return new Proxy({} as PaymentProvider, {
          get(_target, prop) {
            const provider = process.env['PAYMENT_PROVIDER'] ?? 'mock';
            const impl = provider === 'hitpay' ? hitpay : provider === 'xendit' ? xendit : mock;
            return (impl as unknown as Record<string | symbol, unknown>)[prop];
          },
        });
      },
      inject: [MockPaymentProvider, HitPayProvider, XenditProvider],
    },
  ],
  exports: [OrderService, DiscountService],
})
export class OrderModule {}
