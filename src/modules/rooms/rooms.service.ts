import { Injectable } from '@nestjs/common';
import { Room } from './entities/room.entity';
import { RoomsRepository } from './repositories/rooms.repository';

@Injectable()
export class RoomsService {
  constructor(private roomsRepository: RoomsRepository) {}

  async findById(id: string): Promise<Room | null> {
    return await this.roomsRepository.findOne({
      where: { id },
      relations: {
        seats: true,
      },
      order: {
        seats: {
          seatNumber: 'ASC',
        },
      },
    });
  }
}
