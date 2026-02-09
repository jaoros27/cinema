import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Session } from '../entities/session.entity';

@Injectable()
export class SessionsRepository extends Repository<Session> {
  constructor(private dataSource: DataSource) {
    super(Session, dataSource.createEntityManager());
  }

  async findById(id: string): Promise<Session | null> {
    return this.findOne({ where: { id } });
  }

  async findConflictingSession(
    roomId: string,
    newStart: Date,
    newEnd: Date,
  ): Promise<Session | null> {
    return this.createQueryBuilder('session')
      .where('session.roomId = :roomId', { roomId })
      .andWhere(
        `("session"."startsAt" + ("session"."durationMinutes" * INTERVAL '1 minute')) > :newStart`,
        { newStart },
      )
      .andWhere(`"session"."startsAt" < :newEnd`, { newEnd })
      .getOne();
  }
}
