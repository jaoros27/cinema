import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { randomUUID } from 'crypto';
import { ClsModule } from 'nestjs-cls';
import { RedisModule } from './infra/cache/redis.module';
import { DatabaseModule } from './infra/database/database.module';
import { RabbitMQModule } from './infra/messaging/rabbitmq.module';
import { JobsModule } from './jobs/jobs.module';
import { AuthModule } from './modules/auth/auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { SalesModule } from './modules/sales/sales.module';
import { SeatsModule } from './modules/seats/seats.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: () => randomUUID(),
      },
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    RedisModule,
    RabbitMQModule,
    ReservationsModule,
    SalesModule,
    SeatsModule,
    SessionsModule,
    UsersModule,
    RoomsModule,
    AuthModule,
    NotificationsModule,
    JobsModule,
  ],
  providers: [],
})
export class AppModule {}
