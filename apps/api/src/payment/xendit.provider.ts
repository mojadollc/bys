import { Injectable, Logger } from '@nestjs/common';
import type { PaymentProvider, ChargeResult, RefundResult, WebhookVerifyResult } from './payment-provider.interface';

/**
 * XenditProvider — Xendit Payment Request API integration.
 *
 * charge()        → creates a Xendit payment request, returns checkout URL as REDIRECT:<url>
 * refund()        → calls Xendit refund API
 * verifyWebhook() → validates webhook token from x-callback-token header
 *
 * Xendit webhook payload (JSON):
 *   id, external_id, status, amount, currency, payment_method, ...
 *
 * Env vars required:
 *   XENDIT_SECRET_KEY       — server-side secret key (xnd_production_...)
 *   XENDIT_WEBHOOK_TOKEN    — webhook verification token from Xendit dashboard
 *   XENDIT_REDIRECT_URL     — post-payment redirect URL
 */
@Injectable()
export class XenditProvider implements PaymentProvider {
  private readonly logger = new Logger(XenditProvider.name);
  private readonly baseUrl = 'https://api.xendit.co';

  private get secretKey() { return process.env['XENDIT_SECRET_KEY'] ?? ''; }
  private get webhookToken() { return process.env['XENDIT_WEBHOOK_TOKEN'] ?? ''; }
  private get redirectUrl() { return process.env['XENDIT_REDIRECT_URL'] ?? 'https://myluckywheels.com/dashboard/tickets?payment=success'; }

  private get authHeader() {
    // Xendit uses HTTP Basic Auth: base64(secret_key + ":")
    return `Basic ${Buffer.from(`${this.secretKey}:`).toString('base64')}`;
  }

  async charge(
    orderId: string,
    amountCents: number,
    currency: string,
    idempotencyKey: string,
    email = '',
    customerName = '',
  ): Promise<ChargeResult> {
    const amount = amountCents / 100;

    // Use Xendit Invoice API — supports all payment methods (GCash, Maya, cards, OTC, VA)
    // and returns a direct invoice_url for redirect with no extra config needed.
    const body = {
      external_id: idempotencyKey.slice(0, 255),
      amount,
      currency,
      payer_email: email || 'customer@myluckywheels.com',
      description: `MyLuckyWheels ticket purchase`,
      success_redirect_url: this.redirectUrl,
      failure_redirect_url: this.redirectUrl.replace('payment=success', 'payment=failed'),
      customer: {
        given_names: customerName || 'Customer',
        email: email || undefined,
      },
      metadata: { orderId },
    };

    try {
      const res = await fetch(`${this.baseUrl}/v2/invoices`, {
        method: 'POST',
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`Xendit invoice failed: ${res.status} ${err}`);
        return { providerRef: '', status: 'FAILED', failureReason: `Xendit error: ${res.status} ${err}` };
      }

      const data = await res.json() as { id: string; invoice_url: string };
      this.logger.log(`Xendit invoice created: id=${data.id} orderId=${orderId}`);

      if (!data.invoice_url) {
        this.logger.error(`Xendit: no invoice_url in response: ${JSON.stringify(data)}`);
        return { providerRef: data.id, status: 'FAILED', failureReason: 'Xendit: no invoice URL returned' };
      }

      return { providerRef: data.id, status: 'FAILED', failureReason: `REDIRECT:${data.invoice_url}` };
    } catch (e) {
      this.logger.error(`Xendit charge exception: ${e}`);
      return { providerRef: '', status: 'FAILED', failureReason: String(e) };
    }
  }

  async refund(providerRef: string, amountCents: number, reason: string): Promise<RefundResult> {
    const amount = amountCents / 100;
    try {
      const res = await fetch(`${this.baseUrl}/refunds`, {
        method: 'POST',
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
          'api-version': '2022-07-31',
        },
        body: JSON.stringify({ payment_request_id: providerRef, amount, reason }),
      });

      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`Xendit refund failed: ${res.status} ${err}`);
        return { providerRef: '', status: 'FAILED', failureReason: `Xendit refund error: ${res.status}` };
      }

      const data = await res.json() as { id: string; status: string };
      return { providerRef: data.id, status: 'SUCCEEDED' };
    } catch (e) {
      this.logger.error(`Xendit refund exception: ${e}`);
      return { providerRef: '', status: 'FAILED', failureReason: String(e) };
    }
  }

  verifyWebhook(rawBody: string, signature: string): WebhookVerifyResult {
    // Xendit sends the webhook token in x-callback-token header (passed as signature)
    if (!this.webhookToken || signature !== this.webhookToken) {
      this.logger.warn('Xendit webhook token mismatch');
      return { valid: false, orderId: '', status: 'FAILED', providerRef: '', amountCents: 0 };
    }

    try {
      // Xendit Payment Requests V2 payload shape:
      // { event, business_id, created, data: { id, reference_id, status, amount, payment_method: { type } } }
      const envelope = JSON.parse(rawBody) as {
        event?: string;
        data?: {
          id: string;
          reference_id?: string;
          status: string;
          amount: number;
          payment_method?: { type?: string };
        };
        // flat shape fallback (older/invoice webhooks)
        id?: string;
        external_id?: string;
        status?: string;
        amount?: number;
      };

      // Prefer nested data object (V2 payment requests), fall back to flat invoice shape
      const data = envelope.data ?? envelope;
      const id          = (data as { id?: string }).id ?? '';
      const referenceId = (data as { reference_id?: string; external_id?: string }).reference_id
                       ?? (data as { external_id?: string }).external_id
                       ?? id;
      const status      = (data as { status?: string }).status ?? '';
      const amount      = (data as { amount?: number }).amount ?? 0;
      const pmType      = (data as { payment_method?: { type?: string } }).payment_method?.type;

      const amountCents = Math.round(amount * 100);
      const succeeded   = ['SUCCEEDED', 'PAID', 'SETTLED', 'COMPLETED'].includes(status.toUpperCase());

      this.logger.log(`Xendit webhook event=${envelope.event} ref=${referenceId} status=${status}`);

      return {
        valid: true,
        orderId: referenceId,
        status: succeeded ? 'SUCCEEDED' : 'FAILED',
        providerRef: id,
        amountCents,
        paymentMethod: pmType,
      };
    } catch (e) {
      this.logger.error(`Xendit webhook parse error: ${e}`);
      return { valid: false, orderId: '', status: 'FAILED', providerRef: '', amountCents: 0 };
    }
  }
}
