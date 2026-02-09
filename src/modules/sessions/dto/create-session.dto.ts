import {
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateSessionDto {
  @IsNotEmpty()
  @IsString()
  movieTitle: string;

  @IsISO8601()
  @IsNotEmpty()
  startsAt: string;

  @IsNumber()
  @Min(1)
  durationMinutes: number;

  @IsNumber()
  @Min(0.01)
  price: number;

  @IsUUID()
  @IsNotEmpty()
  roomId: string;
}
