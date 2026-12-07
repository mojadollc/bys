import { Injectable, Logger } from '@nestjs/common';
import { createHmac } from 'crypto';
import { ConfigService } from '@nestjs/config';
import type { PaymentProvider, ChargeResult, RefundResult, WebhookVerifyResult } from './payment-provider.interface';

/**
 * HitPayProvider — real HitPay payment integration.
 *
 * charge()         → creates a HitPay payment request, returns redirect URL as providerRef
 * refund()         → calls HitPay refund API
 * verifyWebhook()  → validates HMAC-SHA256 with HITPAY_WEBHOOK_SALT
 *
 * HitPay webhook payload fields (form-encoded):
 *   payment_id, payment_request_id, phone, amount, currency, status, hmac
 *
 * HMAC is computed as: HMAC-SHA256(salt, sorted key=value pairs joined by "")
 */
@Injectable()
export class HitPayProvider implements PaymentProvider {
  private readonly logger = new Logger(HitPayProvider.name);

  // Read live from process.env at call time so saveEnv changes take effect without restart
  private get apiKey()  { return process.env['HITPAY_API_KEY'] ?? ''; }
  private get salt()    { return process.env['HITPAY_WEBHOOK_SALT'] ?? ''; }
  private get sandbox() { return process.env['HITPAY_SANDBOX'] === 'true'; }

  constructor(private config: ConfigService) {}

  private get baseUrl() {
    return this.sandbox
      ? 'https://api.sandbox.hit-pay.com/v1'
      : 'https://api.hit-pay.com/v1';
  }

  async charge(
    orderId: string,
    amountCents: number,
    currency: string,
    idempotencyKey: string,
    email = '',
    customerName = '',
  ): Promise<ChargeResult> {
    const amount = (amountCents / 100).toFixed(2);
    // HitPay reference_number is limited to 100 chars.
    // orderId may be many comma-joined UUIDs (4+ tickets = 147+ chars) which causes a 422.
    // Use idempotencyKey as reference_number (short, deterministic) and store the
    // orderId→idempotencyKey mapping so the webhook handler can resolve it.
    const referenceNumber = idempotencyKey.slice(0, 100);
    const body = new URLSearchParams({
      amount,
      currency,
      email,
      name: customerName,
      redirect_url: process.env['HITPAY_REDIRECT_URL'] ?? 'https://bys.beegoo.app/dashboard/orders?payment=success',
      webhook:      process.env['HITPAY_WEBHOOK_URL'] ?? '',
      reference_number: referenceNumber,
    });

    try {
      const res = await fetch(`${this.baseUrl}/payment-requests`, {
        method: 'POST',
        headers: {
          'X-BUSINESS-API-KEY': this.apiKey,
          'X-Requested-With': 'XMLHttpRequest',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`HitPay charge failed: ${res.status} ${err}`);
        return { providerRef: '', status: 'FAILED', failureReason: `HitPay error: ${res.status}` };
      }

      const data = await res.json() as { id: string; url: string; status: string };
      this.logger.log(`HitPay payment request created: id=${data.id} orderId=${orderId}`);
      // providerRef = payment_request_id — stored for refund lookup
      // url = redirect URL for the user to complete payment
      return { providerRef: data.id, status: 'FAILED', failureReason: `REDIRECT:${data.url}` };
    } catch (e) {
      this.logger.error(`HitPay charge exception: ${e}`);
      return { providerRef: '', status: 'FAILED', failureReason: String(e) };
    }
  }

  async refund(providerRef: string, amountCents: number, reason: string): Promise<RefundResult> {
    const amount = (amountCents / 100).toFixed(2);
    try {
      const res = await fetch(`${this.baseUrl}/refunds`, {
        method: 'POST',
        headers: {
          'X-BUSINESS-API-KEY': this.apiKey,
          'X-Requested-With': 'XMLHttpRequest',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ payment_id: providerRef, amount, remark: reason }).toString(),
      });

      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`HitPay refund failed: ${res.status} ${err}`);
        return { providerRef: '', status: 'FAILED', failureReason: `HitPay refund error: ${res.status}` };
      }

      const data = await res.json() as { id: string; status: string };
      return { providerRef: data.id, status: 'SUCCEEDED' };
    } catch (e) {
      this.logger.error(`HitPay refund exception: ${e}`);
      return { providerRef: '', status: 'FAILED', failureReason: String(e) };
    }
  }

  verifyWebhook(rawBody: string, signature: string): WebhookVerifyResult {
    // HitPay sends form-encoded body
    const params = new URLSearchParams(rawBody);
    const hmacFromPayload = params.get('hmac') ?? '';

    // Build sorted key=value string (exclude hmac itself)
    const sorted = Array.from(params.entries())
      .filter(([k]) => k !== 'hmac')
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}${v}`)
      .join('');

    const expected = createHmac('sha256', this.salt).update(sorted).digest('hex');

    if (expected !== hmacFromPayload) {
      this.logger.warn(`HitPay webhook HMAC mismatch`);
      return { valid: false, orderId: '', status: 'FAILED', providerRef: '', amountCents: 0 };
    }

    const status        = params.get('status');
    const paymentId     = params.get('payment_id') ?? '';
    const requestId     = params.get('payment_request_id') ?? '';
    const orderId       = params.get('reference_number') ?? requestId;
    const amount        = parseFloat(params.get('amount') ?? '0');
    const amountCents   = Math.round(amount * 100);
    const paymentMethod = params.get('payment_method') ?? undefined;

    return {
      valid: true,
      orderId,
      status: status === 'completed' ? 'SUCCEEDED' : 'FAILED',
      providerRef: paymentId,
      amountCents,
      paymentMethod,
    };
  }
}
