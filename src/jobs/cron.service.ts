import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReservationsService } from 'src/modules/reservations/reservations.service';

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  constructor(private readonly reservationsService: ReservationsService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleDailyCleanup() {
    this.logger.log('[Job] Iniciando limpeza de reservas expiradas...');

    const count = await this.reservationsService.processExpiredReservations();

    if (count > 0) {
      this.logger.log(`[Job] ${count} reservas expiradas foram canceladas.`);
    } else {
      this.logger.debug('[Job] Nenhuma reserva expirada encontrada hoje.');
    }
  }
}
