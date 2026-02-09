import { Injectable } from '@nestjs/common';
import { SeatsRepository } from './repositories/seats.repository';

@Injectable()
export class SeatsService {
  constructor(private readonly seatsRepository: SeatsRepository) {}

  async findById(id: string) {
    return this.seatsRepository.findById(id);
  }

  async findByRoomId(roomId: string) {
    return this.seatsRepository.findByRoomId(roomId);
  }
}
