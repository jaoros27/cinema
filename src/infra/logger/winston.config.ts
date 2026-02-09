import { WinstonModule } from 'nest-winston';
import { ClsServiceManager } from 'nestjs-cls';
import * as winston from 'winston';

export const winstonLogger = WinstonModule.createLogger({
  transports: [
    new winston.transports.Console({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.ms(),
        winston.format((info) => {
          const cls = ClsServiceManager.getClsService();
          const requestId = cls?.getId();

          if (requestId) {
            info['requestId'] = requestId;
          }
          return info;
        })(),
        winston.format.json(),
      ),
    }),
  ],
});
