import { Injectable } from '@nestjs/common';
import { DataSource, LessThan, MoreThan, Repository } from 'typeorm';
import { Reservation, ReservationStatus } from '../entities/reservation.entity';

@Injectable()
export class ReservationsRepository extends Repository<Reservation> {
  constructor(private dataSource: DataSource) {
    super(Reservation, dataSource.createEntityManager());
  }
  async findActiveReservation(
    sessionId: string,
    seatId: string,
  ): Promise<Reservation | null> {
    return this.findOne({
      where: [
        {
          sessionId,
          seatId,
          status: ReservationStatus.CONFIRMED,
        },
        {
          sessionId,
          seatId,
          status: ReservationStatus.PENDING,
          expiresAt: MoreThan(new Date()),
        },
      ],
    });
  }

  async findById(reservationId: string): Promise<Reservation | null> {
    return this.findOne({
      where: { id: reservationId },
      relations: ['session', 'seat', 'user'],
    });
  }

  async cancelExpiredReservations(): Promise<number> {
    const result = await this.update(
      {
        status: ReservationStatus.PENDING,
        expiresAt: LessThan(new Date()),
      },
      {
        status: ReservationStatus.CANCELED,
      },
    );

    return result.affected || 0;
  }

  async findAllActiveBySession(sessionId: string): Promise<Reservation[]> {
    return this.find({
      where: [
        {
          sessionId,
          status: ReservationStatus.CONFIRMED,
        },
        {
          sessionId,
          status: ReservationStatus.PENDING,
          expiresAt: MoreThan(new Date()),
        },
      ],
      select: ['seatId', 'status', 'userId'],
    });
  }

  async getUserHistory(userId: string): Promise<Reservation[]> {
    return this.find({
      where: { userId },
      relations: ['session', 'seat'],
      order: { createdAt: 'DESC' },
    });
  }
}
