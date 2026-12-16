import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Reserva, ReservationStatus } from '../reservas/entities/reserva.entity';
import { EmailService } from '../email/email.service';
@Injectable()
export class StripeService {

    private stripe: Stripe;
    private readonly logger = new Logger(StripeService.name);

    constructor(
    private configService: ConfigService,
    private emailService : EmailService,
    @InjectRepository(Reserva)
    private reservationRepo: Repository<Reserva>,
  ) {
    this.stripe = new Stripe(this.configService.getOrThrow<string>('STRIPE_SECRET_KEY'), {
      apiVersion: '2026-11-18.endive', // Usa la versión actual de tu SDK
    });
  }

  // 1. Crear el PaymentIntent para una reserva PENDING
  async createPaymentIntent(reservationId: number): Promise<{ clientSecret: string }> {
    const reservation = await this.reservationRepo.findOneBy({ id: reservationId });

    if (!reservation || reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException('La reserva no es válida o ya ha expirado.');
    }

    // Stripe trabaja en céntimos (ej. 120.50 € -> 12050)
    const amountInCents = Math.round(Number(reservation.totalPrice) * 100);

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'eur',
      automatic_payment_methods: { enabled: true }, // Habilita Tarjeta, Apple Pay, Google Pay, etc.
      metadata: {
        reservationId: reservation.id, // Clave para identificarla en el Webhook
      },
    });

    // Guardamos el ID del PaymentIntent en la reserva
    await this.reservationRepo.update(reservation.id, {
      paymentIntentId: paymentIntent.id,
    });

    return { clientSecret: paymentIntent.client_secret! };
  }

  // 2. Procesar el evento entrante del Webhook
  async handleWebhook(signature: string, rawBody: Buffer) {
    const webhookSecret = this.configService.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: any) {
      this.logger.error(`Error verificando firma Webhook: ${err.message}`);
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    // Manejar el pago completado con éxito
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const reservationId = paymentIntent.metadata?.reservationId;

      if (reservationId) {
        await this.reservationRepo.update(
          { id: Number(reservationId) },
          {
            status: ReservationStatus.CONFIRMED,
            expiresAt: null as any, // Quitamos la fecha de expiración para que el Cron no la cancele
          },
        );
        this.logger.log(`Reserva ${reservationId} CONFIRMADA vía Stripe.`);
      }
    }
    
    return { received: true };
    
  }

  async confirmReservation(reservationId: number): Promise<boolean> {
    // Solo actualizamos si sigue en PENDING (evita ejecuciones duplicadas)
    const result = await this.reservationRepo.update(
      { id: reservationId, status: ReservationStatus.PENDING },
      {
        status: ReservationStatus.CONFIRMED,
        expiresAt: null as any, // Vital para que el Cron no la cancele
      },
    );

    // Si affected === 0, significa que ya fue confirmada previamente
    if (result.affected && result.affected > 0) {
      this.logger.log(`Reserva ${reservationId} CONFIRMADA vía Stripe.`);
      const confirmedReservation = await this.reservationRepo.findOne({
        where: { id: reservationId },
        relations: { room: true },
      });

      if (confirmedReservation) {
        await this.emailService.sendBookingConfirmation(confirmedReservation);
      }
      return true;
    }

    return false;
  }

  async verifyAndConfirmPayment(paymentIntentId: string): Promise<boolean> {
    const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
    const reservationId = Number(paymentIntent.metadata?.reservationId);

    if (paymentIntent.status === 'succeeded' && reservationId) {
      await this.confirmReservation(reservationId);
      return true;
    }
    return false;
  }
}
