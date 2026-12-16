import { Module } from '@nestjs/common';
import { ReservasService } from './reservas.service';
import { ReservasController } from './reservas.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from './entities/reserva.entity';
import { Room } from '../rooms/entities/room.entity';
import { StripeService } from '../payments/stripe.service';
import { EmailModule } from '../email/email.module';
import { EmailService } from '../email/email.service';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva, Room]),EmailModule],
  controllers: [ReservasController],
  providers: [ReservasService,StripeService],
})
export class ReservasModule {}
