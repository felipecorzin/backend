import { Controller, Post, Body, Headers, Req, BadRequestException } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';
import { StripeService } from './stripe.service';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly stripeService: StripeService
  ) {}

  @Post('create-intent')
    createIntent(@Body('reservationId') reservationId: number) {
    return this.stripeService.createPaymentIntent(reservationId);
  }
  
  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ) {
    if (!signature || !req.rawBody) {
      throw new BadRequestException('Falta firma o rawBody');
    }
    return this.stripeService.handleWebhook(signature, req.rawBody);
  }
}
