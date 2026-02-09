import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDatabase1770248010088 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('🌱 Iniciando Seed...');

    // USERS
    const passwordHash = await bcrypt.hash('123456', 10);
    const adminId = randomUUID();
    const clientId = randomUUID();

    await queryRunner.query(`
      INSERT INTO users (id, name, email, password, role) VALUES
      ('${adminId}', 'Admin', 'admin@cinema.com', '${passwordHash}', 'ADMIN'),
      ('${clientId}', 'Cliente Padrão', 'cliente@gmail.com', '${passwordHash}', 'CLIENT');
    `);

    // ROOMS
    const roomStandardId = randomUUID();
    const roomVipId = randomUUID();

    await queryRunner.query(`
      INSERT INTO rooms (id, name, capacity, type) VALUES
      ('${roomStandardId}', 'Sala 1', 50, 'STANDARD'),
      ('${roomVipId}', 'Sala 2', 30, 'VIP');
    `);

    // SEATS
    const generateSeatsSQL = (roomId: string, rows: string[], cols: number) => {
      const values: string[] = [];
      rows.forEach((row, rowIndex) => {
        for (let num = 1; num <= cols; num++) {
          values.push(
            `(gen_random_uuid(), '${row}${num}', ${rowIndex + 1}, ${num}, '${roomId}')`,
          );
        }
      });
      return values.join(',\n');
    };

    const seatsStandard = generateSeatsSQL(
      roomStandardId,
      ['A', 'B', 'C', 'D', 'E'],
      10,
    );
    await queryRunner.query(`
      INSERT INTO seats (id, "seatNumber", "rowNumber", "colNumber", "roomId") 
      VALUES ${seatsStandard}
    `);

    const seatsVip = generateSeatsSQL(roomVipId, ['A', 'B', 'C'], 10);
    await queryRunner.query(`
      INSERT INTO seats (id, "seatNumber", "rowNumber", "colNumber", "roomId") 
      VALUES ${seatsVip}
    `);

    // SESSIONS
    await queryRunner.query(`
      INSERT INTO sessions (id, "movieTitle", "startsAt", "roomId", price, "durationMinutes") VALUES
      (gen_random_uuid(), 'Vida de Inseto', NOW() + INTERVAL '1 day', '${roomStandardId}', 25.00, 150),
      (gen_random_uuid(), 'Avatar 3', NOW() + INTERVAL '2 day', '${roomVipId}', 60.00, 120);
    `);

    console.log('✅ Seed finalizado!');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM sales`);
    await queryRunner.query(`DELETE FROM reservations`);
    await queryRunner.query(`DELETE FROM sessions`);
    await queryRunner.query(`DELETE FROM seats`);
    await queryRunner.query(`DELETE FROM rooms`);
    await queryRunner.query(`DELETE FROM users`);
  }
}
