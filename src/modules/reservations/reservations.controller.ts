import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/auth-types.interface';
import { CreateReservationDto } from './dto/create-reservation';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Body() dto: CreateReservationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const reservation = await this.reservationsService.createReservation(
      dto.sessionId,
      dto.seatId,
      user.userId,
    );

    return {
      id: reservation.id,
      expiresAt: reservation.expiresAt,
    };
  }

  @Get('my-history')
  @UseGuards(JwtAuthGuard)
  async getUserHistory(@CurrentUser() user: JwtPayload) {
    return this.reservationsService.getUserHistory(user.userId);
  }
}
