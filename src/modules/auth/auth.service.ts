import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { APP_ERRORS } from 'src/shared/errors/app-errors';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload, LoginResponse } from './interfaces/auth-types.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResponse> {
    this.logger.debug(
      `[LOGIN] Fluxo de login iniciado com o email: ${loginDto.email}`,
    );
    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user || !(await bcrypt.compare(loginDto.password, user.password))) {
      this.logger.warn(
        `[LOGIN] Tentativa de login falhada. UserID: ${loginDto.email}`,
      );
      throw new UnauthorizedException(
        APP_ERRORS.AUTH.EMAIL_OR_PASSWORD_INCORRECT,
      );
    }

    const payload: JwtPayload = {
      userId: user.id,
      role: user.role,
    };

    this.logger.log(`[LOGIN] Login realizado com sucesso. UserID: ${user.id}`);

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
