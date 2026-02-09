import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { APP_ERRORS } from 'src/shared/errors/app-errors';
import { SeatLockService } from 'src/shared/locks/seat-lock.service';
import {
  Reservation,
  ReservationStatus,
} from '../reservations/entities/reservation.entity';
import { ReservationsService } from '../reservations/reservations.service';
import { RoomsService } from '../rooms/rooms.service';
import { Seat } from '../seats/entities/seat.entity';
import { SeatsService } from '../seats/seats.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { SeatStatusDto } from './dto/seat-status.dto';
import { SessionsRepository } from './repositories/sessions.repository';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly roomsService: RoomsService,
    private readonly seatsService: SeatsService,
    private readonly reservationsService: ReservationsService,
    private readonly seatLockService: SeatLockService,
  ) {}

  async create(dto: CreateSessionDto) {
    this.logger.debug(
      `[CREATE_SESSION] iniciando criação de sessão. Filme: "${dto.movieTitle}", Sala: ${dto.roomId}`,
    );
    await this.getValidRoom(dto.roomId);

    const { startsAt, endsAt } = this.buildSessionTime(
      dto.startsAt,
      dto.durationMinutes,
    );

    await this.ensureNoTimeConflict(dto.roomId, startsAt, endsAt);

    const sessionEntity = this.createSessionEntity(dto, startsAt);

    const newSession = await this.sessionsRepository.save(sessionEntity);

    this.logger.log(
      `[CREATE_SESSION] Sessão criada com sucesso. ID: ${newSession.id}`,
    );

    return newSession;
  }

  async findById(id: string) {
    return this.sessionsRepository.findOne({ where: { id } });
  }

  async getSessionSeats(sessionId: string): Promise<SeatStatusDto[]> {
    this.logger.debug(
      `[GET_SESSION_SEATS] Buscando assentos da sessão: ${sessionId}`,
    );

    const session = await this.getSessionOrFail(sessionId);

    const [allSeats, activeReservations, redisLockedSeats] = await Promise.all([
      this.seatsService.findByRoomId(session.roomId),
      this.reservationsService.findAllActiveBySession(sessionId),
      this.seatLockService.getLockedSeats(sessionId),
    ]);

    const seatStatusMap = this.buildSeatStatusMap(
      activeReservations,
      redisLockedSeats,
    );

    this.logger.debug(
      `[GET_SESSION_SEATS] ${allSeats.length} assentos encontrados para a sessão ${sessionId}`,
    );

    return this.mapSeatsWithStatus(allSeats, seatStatusMap);
  }

  // --- MÉTODOS PRIVADOS AUXILIARES ---

  // Criar sessão

  private async getValidRoom(roomId: string) {
    const room = await this.roomsService.findById(roomId);

    if (!room) {
      this.logger.warn(`[CREATE_SESSION] Sala não encontrada: ${roomId}`);
      throw new NotFoundException(APP_ERRORS.ROOM.NOT_FOUND);
    }

    const seatCount = room.seats?.length ?? 0;

    if (seatCount < 16) {
      this.logger.warn(
        `[CREATE_SESSION] Sala ${roomId} tem assentos insuficientes: ${seatCount} encontrados.`,
      );
      throw new BadRequestException(APP_ERRORS.ROOM.INSUFFICIENT_SEATS);
    }

    return room;
  }

  private buildSessionTime(startsAt: string | Date, durationMinutes: number) {
    const start = new Date(startsAt);
    const end = new Date(start.getTime() + durationMinutes * 60000);

    return { startsAt: start, endsAt: end };
  }

  private async ensureNoTimeConflict(
    roomId: string,
    startsAt: Date,
    endsAt: Date,
  ) {
    const conflictingSession =
      await this.sessionsRepository.findConflictingSession(
        roomId,
        startsAt,
        endsAt,
      );

    if (conflictingSession) {
      this.logger.warn(
        `[CREATE_SESSION] Conflito de horário na sala ${roomId}. Tentativa: ${startsAt.toISOString()}`,
      );
      throw new ConflictException(APP_ERRORS.SESSION.TIME_CONFLICT);
    }
  }

  private createSessionEntity(dto: CreateSessionDto, startsAt: Date) {
    return this.sessionsRepository.create({
      movieTitle: dto.movieTitle,
      durationMinutes: dto.durationMinutes,
      roomId: dto.roomId,
      startsAt,
      price: dto.price,
    });
  }

  // Listar assentos de uma sessão

  private async getSessionOrFail(sessionId: string) {
    const session = await this.sessionsRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      this.logger.warn(
        `[GET_SESSION_SEATS] Sessão não encontrada: ${sessionId}`,
      );
      throw new NotFoundException(APP_ERRORS.SESSION.NOT_FOUND);
    }

    return session;
  }

  private buildSeatStatusMap(
    reservations: Reservation[],
    redisLockedSeats: string[],
  ) {
    const confirmedSeatIds = new Set<string>();
    const pendingSeatIds = new Set<string>();
    const redisLockedSet = new Set(redisLockedSeats);

    for (const res of reservations) {
      if (res.status === ReservationStatus.CONFIRMED) {
        confirmedSeatIds.add(res.seatId);
      } else if (res.status === ReservationStatus.PENDING) {
        pendingSeatIds.add(res.seatId);
      }
    }

    return { confirmedSeatIds, pendingSeatIds, redisLockedSet };
  }

  private mapSeatsWithStatus(
    seats: Seat[],
    seatStatusMap: {
      confirmedSeatIds: Set<string>;
      pendingSeatIds: Set<string>;
      redisLockedSet: Set<string>;
    },
  ): SeatStatusDto[] {
    const { confirmedSeatIds, pendingSeatIds, redisLockedSet } = seatStatusMap;

    return seats.map((seat) => {
      let status: 'AVAILABLE' | 'LOCKED' | 'OCCUPIED' = 'AVAILABLE';

      if (confirmedSeatIds.has(seat.id)) {
        status = 'OCCUPIED';
      } else if (pendingSeatIds.has(seat.id) || redisLockedSet.has(seat.id)) {
        status = 'LOCKED';
      }

      return {
        seatId: seat.id,
        seatNumber: seat.seatNumber,
        row: seat.rowNumber,
        column: seat.colNumber,
        status,
      };
    });
  }
}
