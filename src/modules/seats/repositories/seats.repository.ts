import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Seat } from '../entities/seat.entity';

@Injectable()
export class SeatsRepository extends Repository<Seat> {
  constructor(private dataSource: DataSource) {
    super(Seat, dataSource.createEntityManager());
  }

  async findById(id: string): Promise<Seat | null> {
    return this.findOne({ where: { id } });
  }

  async findByRoomId(roomId: string): Promise<Seat[]> {
    return this.find({ where: { roomId } });
  }
}
