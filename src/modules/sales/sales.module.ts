import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReservationsModule } from '../reservations/reservations.module';
import { Sale } from './entities/sale.entity';
import { SalesRepository } from './repositories/sales.repository';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Sale]), ReservationsModule],
  providers: [SalesService, SalesRepository],
  controllers: [SalesController],
})
export class SalesModule {}
