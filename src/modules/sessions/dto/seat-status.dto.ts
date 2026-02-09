export interface SeatStatusDto {
  seatId: string;
  row: number;
  column: number;
  status: 'AVAILABLE' | 'LOCKED' | 'OCCUPIED';
}
