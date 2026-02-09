import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeatLockService } from 'src/shared/locks/seat-lock.service';
import { ReservationsModule } from '../reservations/reservations.module';
import { RoomsModule } from '../rooms/rooms.module';
import { SeatsModule } from '../seats/seats.module';
import { Session } from './entities/session.entity';
import { SessionsRepository } from './repositories/sessions.repository';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Session]),
    RoomsModule,
    SeatsModule,
    forwardRef(() => ReservationsModule),
  ],
  providers: [SessionsService, SessionsRepository, SeatLockService],
  controllers: [SessionsController],
  exports: [SessionsService],
})
export class SessionsModule {}
