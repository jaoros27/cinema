import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Sale } from '../entities/sale.entity';

@Injectable()
export class SalesRepository extends Repository<Sale> {
  constructor(private dataSource: DataSource) {
    super(Sale, dataSource.createEntityManager());
  }

  async findById(id: string): Promise<Sale | null> {
    return this.findOne({ where: { id } });
  }

  async findByReservationId(reservationId: string): Promise<Sale | null> {
    return this.findOne({ where: { reservationId } });
  }
}
