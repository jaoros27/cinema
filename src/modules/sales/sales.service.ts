import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { APP_ERRORS } from 'src/shared/errors/app-errors';
import { Reservation } from '../reservations/entities/reservation.entity';
import { ReservationsService } from '../reservations/reservations.service';
import { SalesRepository } from './repositories/sales.repository';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);
  constructor(
    private readonly salesRepository: SalesRepository,
    private readonly reservationsService: ReservationsService,
  ) {}

  async createSale(reservationId: string, userId: string) {
    this.logger.debug(
      `[CREATE_SALE] iniciando criação de pagamento para reserva ${reservationId}`,
    );

    const reservation = await this.reservationsService.markAsConfirmed(
      reservationId,
      userId,
    );

    const existingSale =
      await this.salesRepository.findByReservationId(reservationId);

    if (existingSale) {
      return existingSale;
    }

    const price = this.getReservationPriceOrFail(reservation);

    const sale = this.salesRepository.create({
      reservationId,
      price,
    });

    const saved = await this.salesRepository.save(sale);

    this.logger.log(`[CREATE_SALE] Pagamento criado. ID: ${saved.id}`);

    return saved;
  }

  // --- MÉTODOS PRIVADOS AUXILIARES ---

  // Criar Pagamento

  private getReservationPriceOrFail(reservation: Reservation): number {
    const price = reservation.session?.price;

    if (price == null) {
      throw new InternalServerErrorException(
        APP_ERRORS.PAYMENT.PRICE_NOT_FOUND,
      );
    }

    return Number(price);
  }
}
