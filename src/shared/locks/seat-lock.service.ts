import { Injectable } from '@nestjs/common';
import { RedisService } from '../../infra/cache/redis.service';

@Injectable()
export class SeatLockService {
  constructor(private readonly redis: RedisService) {}

  async lockSeat(
    sessionId: string,
    seatId: string,
    userId: string,
    ttlSeconds = 30,
  ): Promise<boolean> {
    const key = `seat:${sessionId}:${seatId}`;

    const result = await this.redis
      .getClient()
      .set(key, userId, 'EX', ttlSeconds, 'NX');

    return result === 'OK';
  }

  async releaseSeat(sessionId: string, seatId: string) {
    const key = `seat:${sessionId}:${seatId}`;
    await this.redis.getClient().del(key);
  }

  async getLockedSeats(sessionId: string): Promise<string[]> {
    const pattern = `seat:${sessionId}:*`;

    const keys = await this.redis.getClient().keys(pattern);

    if (!keys || keys.length === 0) {
      return [];
    }

    return keys.map((key) => key.split(':').pop() || '');
  }
}
