import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateSaleDto {
  @IsNotEmpty()
  @IsUUID()
  reservationId: string;
}
