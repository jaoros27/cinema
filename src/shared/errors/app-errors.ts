export interface AppError {
  code: string;
  message: string;
}

export const APP_ERRORS = {
  AUTH: {
    TOKEN_INVALID: {
      code: 'AUTH-001',
      message: 'Token inválido ou não fornecido.',
    },
    EMAIL_OR_PASSWORD_INCORRECT: {
      code: 'AUTH-002',
      message: 'Email ou senha incorretos.',
    },
    UNAUTHORIZED: {
      code: 'AUTH-003',
      message: 'Usuário não identificado ou sem permissões.',
    },
    ROLE_FORBIDDEN: {
      code: 'AUTH-004',
      message: 'Acesso negado: Seu nível de acesso não permite esta ação.',
    },
  },
  USER: {
    NOT_FOUND: {
      code: 'USR-001',
      message: 'Usuário não encontrado.',
    },
  },
  ROOM: {
    NOT_FOUND: {
      code: 'RM-001',
      message: 'Sala não encontrada.',
    },
    INSUFFICIENT_SEATS: {
      code: 'RM-002',
      message: 'A sala tem menos de 16 assentos.',
    },
  },
  SESSION: {
    NOT_FOUND: {
      code: 'SES-001',
      message: 'Sessão não encontrada.',
    },
    TIME_CONFLICT: {
      code: 'SES-003',
      message: 'Já existe uma sessão neste horário.',
    },
  },
  SEAT: {
    NOT_FOUND: {
      code: 'ST-001',
      message: 'Assento não encontrado.',
    },
    ALREADY_RESERVED: {
      code: 'ST-002',
      message: 'Este assento já está reservado.',
    },
    ALREADY_LOCKED: {
      code: 'ST-003',
      message: 'Este assento está sendo selecionado por outro cliente.',
    },
    NOT_IN_SESSION_ROOM: {
      code: 'ST-004',
      message: 'O assento selecionado não pertence à sala da sessão.',
    },
  },
  RESERVATION: {
    NOT_FOUND: {
      code: 'RES-001',
      message: 'Reserva não encontrada.',
    },
    EXPIRED_OR_CANCELED: {
      code: 'RES-002',
      message: 'A reserva expirou ou foi cancelada.',
    },
    NOT_OWNER: {
      code: 'RES-004',
      message: 'Você não tem permissão para alterar esta reserva.',
    },
  },
  PAYMENT: {
    PRICE_NOT_FOUND: {
      code: 'PAY-001',
      message: 'Erro crítico: Preço da sessão não encontrado.',
    },
  },
} as const;
