import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { StripeService } from './stripe.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { Reserva } from '../reservas/entities/reserva.entity';
import { EmailModule } from '../email/email.module';
import { EmailService } from '../email/email.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment,Reserva]),EmailModule],
  controllers: [PaymentsController],
  providers: [PaymentsService,StripeService,EmailService],
})
export class PaymentsModule {}
