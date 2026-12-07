import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { PrismaModule } from '../common/prisma.module';
import { AdminModule } from '../admin/admin.module';
import { NotificationModule } from '../notification/notification.module';
import { ArenaService } from './arena.service';
import { ArenaController, ArenaUserController, ArenaAdminController } from './arena.controller';
import { IdempotencyMiddleware } from '../common/idempotency.middleware';

@Module({
  imports: [PrismaModule, AdminModule, NotificationModule],
  controllers: [ArenaController, ArenaUserController, ArenaAdminController],
  providers: [ArenaService],
  exports: [ArenaService],
})
export class ArenaModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(IdempotencyMiddleware)
      .forRoutes(
        { path: 'admin/arena/events/*/live-draw/pick/*', method: RequestMethod.POST },
        { path: 'arena/events/*/live-draw/pick/*', method: RequestMethod.POST },
      );
  }
}
