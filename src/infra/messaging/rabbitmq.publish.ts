import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { RABBITMQ_SERVICE } from './rabbitmq.constants';

@Injectable()
export class RabbitMQPublisher {
  constructor(
    @Inject(RABBITMQ_SERVICE)
    private readonly client: ClientProxy,
  ) {}

  async publish<T = unknown>(event: string, payload: T): Promise<void> {
    await firstValueFrom(this.client.emit(event, payload));
  }
}
