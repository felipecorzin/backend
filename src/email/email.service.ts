import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Reserva } from '../reservas/entities/reserva.entity';

@Injectable()
export class EmailService {

    private readonly logger = new Logger(EmailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendBookingConfirmation(reserva: Reserva): Promise<void> {
    const bookingReference = `HR-${String(reserva.id).slice(0, 6).toUpperCase()}`;

    const checkInDate = new Date(`${reserva.checkIn}T00:00:00Z`);
    const checkOutDate = new Date(`${reserva.checkOut}T00:00:00Z`);
    const nights = Math.max(
      1,
      Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 3600 * 24)),
    );

    const formattedCheckIn = this.formatDateEs(reserva.checkIn);
    const formattedCheckOut = this.formatDateEs(reserva.checkOut);
    const formattedTotal = new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
    }).format(Number(reserva.totalPrice));

    // Objeto context exacto que recibe booking-confirmed.hbs
    const context = {
      guestName: reserva.guestName,
      bookingReference,
      roomName: reserva.room?.name ?? 'Habitación Rural',
      bedType: reserva.room?.bedType ?? 'Estándar',
      checkIn: formattedCheckIn,
      checkOut: formattedCheckOut,
      nights,
      nightsLabel: nights === 1 ? 'noche' : 'noches',
      totalPrice: formattedTotal,
      year: new Date().getFullYear(),
    };

    try {
      await this.mailerService.sendMail({
        to: reserva.guestEmail,
        subject: `Reserva Confirmada (${bookingReference}) - Hostal Rural`,
        template: __dirname + '/templates/reserva-confirmada',
        context: {
          bookingReference,
          guestName: reserva.guestName,
          roomName: reserva.room?.name ?? 'Habitación Rural',
          bedType: reserva.room?.bedType ?? 'Estándar',
          checkIn: formattedCheckIn,
          checkOut: formattedCheckOut,
          nights,
          totalPrice: formattedTotal,
        },
      });
      this.logger.log(`Email de confirmación enviado a ${reserva.guestEmail} (${bookingReference})`);
    } catch (error: any) {
      // Capturamos el error para no tumbar el Webhook de Stripe si falla el servidor SMTP
      this.logger.error(
        `Error enviando email de confirmación a ${reserva.guestEmail}: ${error.message}`,
      );
    }
  }

  private formatDateEs(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  }
}
