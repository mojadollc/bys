import {
  Controller, Post, Get, Patch, Delete, Body, Param, UseGuards,
  RawBodyRequest, Req, Headers, HttpCode, Logger, Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { OrderService } from './order.service';
import { DiscountService, CreateDiscountDto, UpdateDiscountDto } from './discount.service';
import { CreateOrderDto, RefundOrderDto } from './order.dto';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';
import { AdminGuard, AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payment/payment-provider.interface';
import { Inject } from '@nestjs/common';

@ApiTags('orders')
@Controller('orders')
export class OrderController {
  private readonly logger = new Logger(OrderController.name);

  constructor(
    private readonly orderService: OrderService,
    private readonly discountService: DiscountService,
    @Inject(PAYMENT_PROVIDER) private readonly payment: PaymentProvider,
  ) {}

  /** Fee info — public, used by frontend to show fee breakdown */
  @Get('fees')
  getFees() {
    return this.orderService.getFeeInfo();
  }

  /** Active discount rules — public, used by frontend to show discount preview */
  @Get('discounts')
  getDiscounts() {
    return this.discountService.findAll();
  }

  /** Discount rules filtered by raffle — public */
  @Get('discounts/:raffleId')
  getDiscountsByRaffle(@Param('raffleId') raffleId: string) {
    return this.discountService.findByRaffle(raffleId);
  }

  // ── Admin discount CRUD ─────────────────────────────────────────────────────────────────

  @Post('discounts')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('orders')
  @ApiBearerAuth()
  createDiscount(@Body() dto: CreateDiscountDto) {
    return this.discountService.create(dto);
  }

  @Patch('discounts/:id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('orders')
  @ApiBearerAuth()
  updateDiscount(@Param('id') id: string, @Body() dto: UpdateDiscountDto) {
    return this.discountService.update(id, dto);
  }

  @Delete('discounts/:id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('orders')
  @ApiBearerAuth()
  @HttpCode(200)
  removeDiscount(@Param('id') id: string) {
    return this.discountService.remove(id);
  }

  /** Create an order from slot reservations and charge via payment provider */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: { id: string }) {
    return this.orderService.createOrder(dto, user.id);
  }

  /** Get a single order (owner only) */
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.orderService.getOrder(id, user.id);
  }

  /** Customer order history */
  @Get('my/history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  myOrders(@CurrentUser() user: { id: string }) {
    return this.orderService.getMyOrders(user.id);
  }

  /** Re-fetch payment URL for an existing PENDING order (e.g. user closed HitPay tab) */
  @Post(':id/payment-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getPaymentUrl(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.orderService.getPaymentUrl(id, user.id);
  }

  /** Request a refund (owner only, PAID orders) */
  @Post('refund')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  refund(@Body() dto: RefundOrderDto, @CurrentUser() user: { id: string }) {
    return this.orderService.refundOrder(dto, user.id);
  }

  /**
   * Mock payment webhook endpoint.
   * Verifies HMAC-SHA256 signature in X-Mock-Signature header.
   * In production this would be the provider's callback URL.
   */
  @Post('webhook/mock')
  @HttpCode(200)
  async webhookMock(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-mock-signature') signature: string,
  ) {
    return this.handleWebhook(req, signature ?? '');
  }

  @Post('webhook/hitpay')
  @HttpCode(200)
  async webhookHitpay(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-hitpay-signature') signature: string,
  ) {
    return this.handleWebhook(req, signature ?? '');
  }

  @Post('webhook/xendit')
  @HttpCode(200)
  async webhookXendit(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-callback-token') callbackToken: string,
  ) {
    return this.handleWebhook(req, callbackToken ?? '');
  }

  @Post('webhook/stripe')
  @HttpCode(200)
  async webhookStripe(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.handleWebhook(req, signature ?? '');
  }

  private async handleWebhook(req: RawBodyRequest<Request>, signature: string) {
    // rawBody is the exact bytes from the request — required for HMAC verification.
    // With rawBody:true in main.ts this is always populated.
    // Fallback: if body is form-encoded, reconstruct from req.body object.
    let rawBody: string;
    if (req.rawBody) {
      rawBody = req.rawBody.toString('utf8');
    } else {
      // Fallback for form-encoded: reconstruct from parsed body
      rawBody = new URLSearchParams(req.body as Record<string, string>).toString();
    }
    this.logger.debug(`Webhook rawBody: ${rawBody.slice(0, 200)}`);
    const result = this.payment.verifyWebhook(rawBody, signature);
    if (!result.valid) {
      this.logger.warn(`Webhook HMAC invalid. sig=${signature} body=${rawBody.slice(0, 200)}`);
      return { received: false, reason: 'Invalid signature' };
    }
    await this.orderService.handleWebhook(
      result.orderId, result.status, result.providerRef, result.amountCents, result.paymentMethod,
    );
    return { received: true };
  }
}
