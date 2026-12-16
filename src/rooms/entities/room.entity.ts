import { Column, CreateDateColumn, DeleteDateColumn, 
    Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { RoomImage } from "./room-image.entity";
import { Reserva } from "../../reservas/entities/reserva.entity";

@Entity()
export class Room {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column('text')
    description: string;

    @Column()
    capacity: number;

    @Column('decimal', { precision: 10, scale: 2 })
    pricePerNight: number;

    @OneToMany(() => RoomImage, (image) => image.room, {
    cascade: true,
    eager: true,
    })
    images: RoomImage[];

    @OneToMany(() => Reserva, (reserva) => reserva.room)
    room: Reserva[];

    @Column({nullable: true})
    amenities: string;

    @Column()
    bedType: string;

    @Column()
    sizeSqm: number;

    @CreateDateColumn()
    createdAt: Date;
    
    @UpdateDateColumn()
    updatedAt: Date;

    @DeleteDateColumn()
    deletedAt: Date;
}

