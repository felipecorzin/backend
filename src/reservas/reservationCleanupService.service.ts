import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Reserva, ReservationStatus } from './entities/reserva.entity';

@Injectable()
export class ReservationCleanupService {
  private readonly logger = new Logger(ReservationCleanupService.name);

  constructor(
    @InjectRepository(Reserva)
    private reservationRepo: Repository<Reserva>,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async releaseExpiredLocks() {
    const result = await this.reservationRepo.update(
      {
        status: ReservationStatus.PENDING,
        expiresAt: LessThan(new Date()),
      },
      {
        status: ReservationStatus.CANCELLED,
      }
    );

    if (result.affected && result.affected > 0) {
      this.logger.log(`Liberadas ${result.affected} reservas expiradas.`);
    }
  }
}