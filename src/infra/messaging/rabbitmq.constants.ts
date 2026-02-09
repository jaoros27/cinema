export const RABBITMQ_SERVICE = 'RABBITMQ_SERVICE';

export const EVENTS = {
  RESERVATION_CREATED: 'reservation.created',
  PAYMENT_CONFIRMED: 'payment.confirmed',

  // @@TODO Eventos adicionais sugeridos (no momento, como o redis expira as reservas, não temos um mecanismo de delay para emitir eventos de expiração, mas deixo aqui como sugestão para uma implementação futura):
  RESERVATION_EXPIRED: 'reservation.expired', // Seria necessário uma fila de delay ou um mecanismo para processar reservas expiradas
  SEAT_LIBERATED: 'seat.liberated', // Seria emitido quando uma reserva é cancelada ou expira, para atualizar a disponibilidade do assento em tempo real
};
