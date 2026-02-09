import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { APP_ERRORS } from 'src/shared/errors/app-errors';
import { EVENTS } from '../../infra/messaging/rabbitmq.constants';
import { RabbitMQPublisher } from '../../infra/messaging/rabbitmq.publish';
import { SeatLockService } from '../../shared/locks/seat-lock.service';
import { SeatsService } from '../seats/seats.service';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { ReservationsRepository } from './repositories/reservations.repository';

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    private readonly seatLockService: SeatLockService,
    private readonly eventPublisher: RabbitMQPublisher,
    private readonly reservationsRepository: ReservationsRepository,
    @Inject(forwardRef(() => SessionsService))
    private readonly sessionsService: SessionsService,
    private readonly seatsService: SeatsService,
    private readonly usersService: UsersService,
  ) {}

  async createReservation(sessionId: string, seatId: string, userId: string) {
    this.logger.log(
      `[CREATE_RESERVATION] iniciando criação de reserva para sessão ${sessionId}, assento ${seatId}, usuário ${userId}`,
    );

    const { user } = await this.loadAndValidateEntities(
      sessionId,
      seatId,
      userId,
    );

    const ttlSeconds = 30;

    await this.acquireSeatLock(sessionId, seatId, userId, ttlSeconds);

    try {
      await this.ensureSeatIsAvailable(sessionId, seatId);

      const reservation = await this.createAndSaveReservation(
        sessionId,
        seatId,
        userId,
        ttlSeconds,
      );

      await this.publishReservationCreatedEvent(reservation, user);

      this.logger.log(
        `[CREATE_RESERVATION] Reserva criada (PENDING). ID: ${reservation.id} - Expira em ${ttlSeconds}s`,
      );

      return reservation;
    } catch (error) {
      this.logger.warn(
        `[CREATE_RESERVATION] Falha no processo de reserva. Liberando lock do assento ${seatId}. Erro: ${error}`,
      );
      await this.seatLockService.releaseSeat(sessionId, seatId);
      throw error;
    }
  }

  async markAsConfirmed(reservationId: string, userId: string) {
    const reservation = await this.getValidReservation(reservationId, userId);

    if (reservation.status === ReservationStatus.CONFIRMED) {
      this.logger.debug(
        `[CONFIRM_RESERVATION] Reserva ${reservationId} já estava confirmada. Ignorando processamento.`,
      );
      return reservation;
    }

    reservation.status = ReservationStatus.CONFIRMED;
    reservation.updatedAt = new Date();

    const saved = await this.reservationsRepository.save(reservation);

    await Promise.all([
      this.releaseSeat(reservation),
      this.publishPaymentConfirmedEvent(reservation),
    ]);

    this.logger.log(
      `[CONFIRM_RESERVATION] Reserva CONFIRMADA e PAGA. ID: ${saved.id}, User: ${userId}`,
    );

    return saved;
  }

  async getUserHistory(userId: string) {
    const history = await this.reservationsRepository.getUserHistory(userId);

    return history.map((res) => ({
      id: res.id,
      date: res.createdAt,
      status: res.status,
      movieTitle: res.session?.movieTitle || 'Filme',
      sessionDate: res.session?.startsAt,
      seat: res.seat?.seatNumber,
      price: res.session?.price,
    }));
  }

  async processExpiredReservations(): Promise<number> {
    return this.reservationsRepository.cancelExpiredReservations();
  }

  async findAllActiveBySession(sessionId: string) {
    return this.reservationsRepository.findAllActiveBySession(sessionId);
  }

  // --- MÉTODOS PRIVADOS AUXILIARES ---

  // Criar reserva

  private async loadAndValidateEntities(
    sessionId: string,
    seatId: string,
    userId: string,
  ) {
    const [session, seat, user] = await Promise.all([
      this.sessionsService.findById(sessionId),
      this.seatsService.findById(seatId),
      this.usersService.findById(userId),
    ]);

    if (!session) throw new NotFoundException(APP_ERRORS.SESSION.NOT_FOUND);
    if (!seat) throw new NotFoundException(APP_ERRORS.SEAT.NOT_FOUND);
    if (!user) throw new NotFoundException(APP_ERRORS.USER.NOT_FOUND);

    if (session.roomId !== seat.roomId) {
      throw new BadRequestException(APP_ERRORS.SEAT.NOT_IN_SESSION_ROOM);
    }

    return { session, seat, user };
  }

  private async acquireSeatLock(
    sessionId: string,
    seatId: string,
    userId: string,
    ttlSeconds: number,
  ) {
    const lockAcquired = await this.seatLockService.lockSeat(
      sessionId,
      seatId,
      userId,
      ttlSeconds,
    );

    if (!lockAcquired) {
      throw new ConflictException(APP_ERRORS.SEAT.ALREADY_LOCKED);
    }
  }

  private async ensureSeatIsAvailable(sessionId: string, seatId: string) {
    const activeReservation =
      await this.reservationsRepository.findActiveReservation(
        sessionId,
        seatId,
      );

    if (activeReservation) {
      throw new ConflictException(APP_ERRORS.SEAT.ALREADY_RESERVED);
    }
  }

  private async createAndSaveReservation(
    sessionId: string,
    seatId: string,
    userId: string,
    ttlSeconds: number,
  ) {
    const reservation = this.reservationsRepository.create({
      sessionId,
      seatId,
      userId,
      status: ReservationStatus.PENDING,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    });

    return this.reservationsRepository.save(reservation);
  }

  private async publishReservationCreatedEvent(
    reservation: Reservation,
    user: User,
  ) {
    await this.eventPublisher.publish(EVENTS.RESERVATION_CREATED, {
      email: user.email,
      message: `Reserva ${reservation.id} criada. Pague em 30 segundos!`,
      reservationId: reservation.id,
    });
  }

  // Marcar como paga/confirmada

  private async getValidReservation(reservationId: string, userId: string) {
    const reservation =
      await this.reservationsRepository.findById(reservationId);

    if (!reservation) {
      this.logger.warn(
        `[CONFIRM_RESERVATION] Reserva ${reservationId} não encontrada para confirmação.`,
      );
      throw new NotFoundException(APP_ERRORS.RESERVATION.NOT_FOUND);
    }

    if (reservation.userId !== userId) {
      this.logger.warn(
        `[CONFIRM_RESERVATION] Usuário ${userId} não é dono da reserva ${reservationId}.`,
      );
      throw new ForbiddenException(APP_ERRORS.RESERVATION.NOT_OWNER);
    }

    if (
      reservation.status === ReservationStatus.CANCELED ||
      reservation.expiresAt < new Date()
    ) {
      this.logger.warn(
        `[CONFIRM_RESERVATION] Reserva ${reservationId} já está cancelada ou expirou.`,
      );
      throw new BadRequestException(APP_ERRORS.RESERVATION.EXPIRED_OR_CANCELED);
    }

    return reservation;
  }

  private async releaseSeat(reservation: Reservation) {
    try {
      await this.seatLockService.releaseSeat(
        reservation.sessionId,
        reservation.seatId,
      );
    } catch (err) {
      console.error('Erro ao limpar lock do Redis:', err);
    }
  }

  private async publishPaymentConfirmedEvent(reservation: Reservation) {
    await this.eventPublisher.publish(EVENTS.PAYMENT_CONFIRMED, {
      email: reservation.user.email,
      userName: reservation.user.name,
      reservationId: reservation.id,
      movieTitle: reservation.session.movieTitle,
      seatNumber: reservation.seat.seatNumber,
      price: reservation.session.price,
      date: reservation.session.startsAt,
    });
  }
}
