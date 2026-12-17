import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ReservasService } from './reservas.service';
import { CreatePendingReservationDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { ReservationStatus } from './entities/reserva.entity';

@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  @Post('lock')
  create(@Body() createReservaDto: CreatePendingReservationDto) {
    return this.reservasService.createPendingLock(createReservaDto);
  }

  @Get('verify-payment') // 👈 Sin ":paymentIntentId" aquí
  async verifyByPaymentIntent(
    @Query('paymentIntentId') paymentIntentId: string, // 👈 @Query en lugar de @Param
  ) {
    return this.reservasService.findByPaymentIntent(paymentIntentId);
  }

  @Post('resend-confirmation')
  resendConfirmation(@Body('paymentIntentId') paymentIntentId: string) {
    return this.reservasService.resendConfirmationEmail(paymentIntentId);
  }

  // reservations.controller.ts
  @Get('admin/daily-operations')
  getDailyOperations(@Query('date') date?: string) {
    // Si no se pasa fecha, usa hoy en formato YYYY-MM-DD
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.reservasService.getDailyOperations(targetDate);
  }

  @Patch(':id/operational-status')
  updateOperationalStatus(
    @Param('id') id: string,
    @Body('status') status: ReservationStatus.CHECKED_IN | ReservationStatus.CHECKED_OUT,
  ) {
    return this.reservasService.update(id, { status });
  }

  // @Get()
  // findAll() {
  //   return this.reservasService.findAll();
  // }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.reservasService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateReservaDto: UpdateReservaDto) {
  //   return this.reservasService.update(+id, updateReservaDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.reservasService.remove(+id);
  // }
}
