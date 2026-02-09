import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { APP_ERRORS } from 'src/shared/errors/app-errors';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(err: any, user: any): TUser {
    if (err || !user) {
      throw err || new UnauthorizedException(APP_ERRORS.AUTH.TOKEN_INVALID);
    }

    return user as TUser;
  }
}
