import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { AppError } from '../errors/app-errors';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === 'object' && 'code' in exceptionResponse) {
      const { code, message } = exceptionResponse as AppError;
      response.status(status).json({
        code,
        message,
      });
    } else {
      response.status(status).json(exceptionResponse);
    }
  }
}
