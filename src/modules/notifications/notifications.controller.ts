import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { EVENTS } from 'src/infra/messaging/rabbitmq.constants';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern(EVENTS.RESERVATION_CREATED)
  async handleReservationCreated(
    @Payload() data: any,
    @Ctx() context: RmqContext,
  ) {
    await this.notificationsService.sendEmail(
      data.email,
      'Sua reserva foi criada!',
      data.message,
    );

    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    channel.ack(originalMsg);
  }

  @EventPattern(EVENTS.PAYMENT_CONFIRMED)
  async handlePaymentConfirmed(
    @Payload() data: any,
    @Ctx() context: RmqContext,
  ) {
    const emailSubject = `🎟️ Seu ingresso para ${data.movieTitle} está aqui!`;

    const emailBody = `
      Olá ${data.userName}!
      
      Seu pagamento foi confirmado com sucesso.
      Aqui estão os detalhes do seu ingresso:
      
      🎬 Filme: ${data.movieTitle}
      📅 Data: ${new Date(data.date).toLocaleString('pt-BR')}
      💺 Assento: ${data.seatNumber}
      💰 Valor Pago: R$ ${data.price}
      🆔 Código do Ingresso: ${data.reservationId}
      
      Bom filme!
    `;

    await this.notificationsService.sendEmail(
      data.email,
      emailSubject,
      emailBody,
    );

    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    channel.ack(originalMsg);
  }
}
