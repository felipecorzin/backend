import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreatePendingReservationDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { Reserva, ReservationStatus } from './entities/reserva.entity';
import { Room } from '../rooms/entities/room.entity';
import { EmailService } from '../email/email.service';
import { Stripe } from 'stripe';
import { StripeService } from '../payments/stripe.service';


@Injectable()
export class ReservasService {

  private stripe: Stripe;
  // Mapa en memoria para evitar reenvíos masivos (cooldown de 60 segundos por reserva)
  private readonly resendCooldowns = new Map<number, number>();

  constructor(
    @InjectRepository(Reserva)
    private reservaRepo: Repository<Reserva>,
    @InjectRepository(Room)
    private roomRepo: Repository<Room>,
    private emailService: EmailService,
    private readonly stripeService: StripeService
  ) {}

  async createPendingLock(dto: CreatePendingReservationDto): Promise<Reserva> {
    const room = await this.roomRepo.findOneBy({ id: dto.roomId });
    if (!room) throw new NotFoundException('Habitación no encontrada');

    // Calcular noches y precio total en el servidor (nunca confiar solo en el cliente)
    const nights = Math.ceil(
      (new Date(dto.checkOut).getTime() - new Date(dto.checkIn).getTime()) / (1000 * 3600 * 24)
    );
    const totalPrice = Number(room.pricePerNight) * nights;

    // Bloqueo de 15 minutos
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const reservation = this.reservaRepo.create({
      ...dto,
      roomId: dto.roomId,
      status: ReservationStatus.PENDING,
      totalPrice,
      expiresAt,
    });

    try {
      return await this.reservaRepo.save(reservation);
    } catch (error: any) {
      // Código PostgreSQL '23P01' = violación de restricción EXCLUDE (fechas solapadas)
      if (error.code === '23P01') {
        throw new ConflictException(
          'Lo sentimos, otro huésped acaba de bloquear esta habitación para estas fechas.'
        );
      }
      throw error;
    }
  }

  async findByPaymentIntent(paymentIntentId: string) {
    if (!paymentIntentId || !paymentIntentId.startsWith('pi_')) {
      throw new BadRequestException('Identificador de pago no válido.');
    }

    const reservation = await this.reservaRepo.findOne({
      where: { paymentIntentId },
      relations: { room: true },
      select: {
        id: true,
        checkIn: true,
        checkOut: true,
        status: true,
        totalPrice: true,
        guestName: true,
        guestEmail: true,
        room: {
          id: true,
          name: true,
          bedType: true,
          images: true,
        },
      },
    });

    if (!reservation) {
      throw new NotFoundException('No se encontró ninguna reserva asociada a este pago.');
    }

    if (reservation.status === ReservationStatus.PENDING) {
      const isPaid = await this.stripeService.verifyAndConfirmPayment(paymentIntentId);
      if (isPaid) {
        reservation.status = ReservationStatus.CONFIRMED;
      }
    }

    // Generamos un código de localización corto y amigable para el huésped (ej. HR-A1B2C3)
    const bookingReference = `HR-${String(reservation.id).slice(0, 6).toUpperCase()}`;

    return {
      ...reservation,
      bookingReference,
    };
  }

  async resendConfirmationEmail(paymentIntentId: string) {
    if (!paymentIntentId || !paymentIntentId.startsWith('pi_')) {
      throw new BadRequestException('Identificador de pago no válido.');
    }

    const reservation = await this.reservaRepo.findOne({
      where: { paymentIntentId },
      relations: {'room': true},
    });

    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada.');
    }

    if (reservation.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException('Solo se pueden reenviar correos de reservas confirmadas.');
    }

    // Control anti-spam: 60 segundos entre reenvíos
    const now = Date.now();
    const lastSent = this.resendCooldowns.get(reservation.id) ?? 0;
    const remainingSeconds = Math.ceil((60_000 - (now - lastSent)) / 1000);

    if (remainingSeconds > 0) {
      throw new HttpException(
        `Por favor, espera ${remainingSeconds} segundos antes de volver a reenviar el correo.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.emailService.sendBookingConfirmation(reservation);
    this.resendCooldowns.set(reservation.id, now);

    return {
      message: `Correo de confirmación reenviado a ${reservation.guestEmail}`,
    };
  }

  async getDailyOperations(date: string) {
    const [checkIns, checkOuts, inHouseCount, totalRooms] = await Promise.all([
      // 1. Llegadas previstas hoy (CONFIRMED) o ya registradas hoy (CHECKED_IN)
      this.reservaRepo.find({
        where: {
          checkIn: date,
          status: In([ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN]),
        },
        relations: { room: true },
        order: { room: { name: 'ASC' } },
      }),

      // 2. Salidas previstas hoy (CHECKED_IN o CONFIRMED) o ya realizadas hoy (CHECKED_OUT)
      this.reservaRepo.find({
        where: {
          checkOut: date,
          status: In([ReservationStatus.CHECKED_IN, ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_OUT]),
        },
        relations: { room: true },
        order: { room: { name: 'ASC' } },
      }),

      // 3. Habitaciones ocupadas esta noche (para KPI de ocupación)
      this.reservaRepo
        .createQueryBuilder('res')
        .where('res.checkIn <= :date AND res.checkOut > :date', { date })
        .andWhere('res.status IN (:...statuses)', {
          statuses: [ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN],
        })
        .getCount(),

      this.roomRepo.count(),
    ]);

    return {
      date,
      stats: {
        totalCheckIns: checkIns.length,
        pendingCheckIns: checkIns.filter((r) => r.status === ReservationStatus.CONFIRMED).length,
        totalCheckOuts: checkOuts.length,
        pendingCheckOuts: checkOuts.filter((r) => r.status !== ReservationStatus.CHECKED_OUT).length,
        occupiedRooms: inHouseCount,
        totalRooms,
      },
      checkIns,
      checkOuts,
    };
  }

  // findAll() {
  //   return `This action returns all reservas`;
  // }

  // findOne(id: number) {
  //   return `This action returns a #${id} reserva`;
  // }

  update(id: string, status:any) {
    return `This action updates a #${id} reserva`;
  }

  // remove(id: number) {
  //   return `This action removes a #${id} reserva`;
  // }
}

