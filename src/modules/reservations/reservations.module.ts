import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeatLockService } from 'src/shared/locks/seat-lock.service';
import { SeatsModule } from '../seats/seats.module';
import { SessionsModule } from '../sessions/sessions.module';
import { UsersModule } from '../users/users.module';
import { Reservation } from './entities/reservation.entity';
import { ReservationsRepository } from './repositories/reservations.repository';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reservation]),
    SeatsModule,
    UsersModule,
    forwardRef(() => SessionsModule),
  ],
  controllers: [ReservationsController],
  providers: [ReservationsService, ReservationsRepository, SeatLockService],
  exports: [ReservationsService],
})
export class ReservationsModule {}
