import { Module } from '@nestjs/common';
import { ReservationsModule } from 'src/modules/reservations/reservations.module';
import { CronService } from './cron.service';

@Module({
  imports: [ReservationsModule],
  providers: [CronService],
})
export class JobsModule {}
