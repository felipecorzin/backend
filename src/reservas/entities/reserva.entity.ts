import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Index } from 'typeorm';
import { Room } from '../../rooms/entities/room.entity';

export enum ReservationStatus {
  PENDING = 'PENDING',         // Bloqueo temporal
  CONFIRMED = 'CONFIRMED',     // Pagada, pendiente de llegada
  CHECKED_IN = 'CHECKED_IN',   // Huésped alojado en el hostal
  CHECKED_OUT = 'CHECKED_OUT', // Estancia finalizada
  CANCELLED = 'CANCELLED',
}

@Entity('reservas')
// Esta restricción a nivel de BD impide físicamente solapamientos de fechas para la misma habitación
@Index('no_overlapping_reservations', { synchronize: false }) 
export class Reserva {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Room)
    room: Room;

    @Column()
    roomId: number;

    @Column({ type: 'date' })
    checkIn: string; // Formato YYYY-MM-DD

    @Column({ type: 'date' })
    checkOut: string; // Formato YYYY-MM-DD

    @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.PENDING })
    status: ReservationStatus;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    totalPrice: number;

    @Column()
    guestName: string;

    @Column()
    guestEmail: string;

    @Column({ type: 'timestamp', nullable: true })
    expiresAt: Date; // Para liberar reservas PENDING no pagadas tras 15 mins

    @Column({ nullable: true })
    paymentIntentId?: string;

    @Column({ type: 'jsonb', nullable: true })
    priceBreakdown?: { date: string; price: number; appliedRule: string }[];
}
