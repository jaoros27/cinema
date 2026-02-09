import { Seat } from 'src/modules/seats/entities/seat.entity';
import { Session } from 'src/modules/sessions/entities/session.entity';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

export enum RoomType {
  STANDARD = 'STANDARD',
  VIP = 'VIP',
}

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'int' })
  capacity: number;

  @Column({ type: 'enum', enum: RoomType, default: RoomType.STANDARD })
  type: RoomType;

  @OneToMany(() => Session, (session) => session.room)
  sessions: Session[];

  @OneToMany(() => Seat, (seat) => seat.room)
  seats: Seat[];
}
