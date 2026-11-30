import { Injectable, Logger } from '@nestjs/common';
import { createHmac } from 'crypto';
import { ConfigService } from '@nestjs/config';
import type {
  PaymentProvider, ChargeResult, RefundResult, WebhookVerifyResult,
} from './payment-provider.interface';

/**
 * MockPaymentProvider — simulated payment adapter for Phase 5.
 *
 * ⚠️  NO REAL MONEY IS MOVED. This provider is for development and testing
 *     only. Activating a live payment provider requires written approval from
 *     the provider and applicable legal authorisation.
 *
 * Behaviour:
 *  - charge()  → always SUCCEEDED (deterministic for tests)
 *  - refund()  → always SUCCEEDED
 *  - verifyWebhook() → validates HMAC-SHA256 signature with MOCK_WEBHOOK_SECRET
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  private readonly logger = new Logger(MockPaymentProvider.name);
  private readonly secret: string;

  constructor(private config: ConfigService) {
    this.secret = this.config.get<string>('MOCK_WEBHOOK_SECRET', 'mock-webhook-secret-dev');
  }

  async charge(
    orderId: string,
    amountCents: number,
    currency: string,
    idempotencyKey: string,
    email = '',
    customerName = '',
  ): Promise<ChargeResult> {
    const providerRef = `mock_ch_${idempotencyKey.slice(0, 16)}`;
    this.logger.log(`[MOCK] charge orderId=${orderId} amount=${amountCents} ${currency} ref=${providerRef}`);
    return { providerRef, status: 'SUCCEEDED' };
  }

  async refund(providerRef: string, amountCents: number, reason: string): Promise<RefundResult> {
    const refundRef = `mock_re_${providerRef.slice(-12)}`;
    this.logger.log(`[MOCK] refund ref=${providerRef} amount=${amountCents} reason=${reason}`);
    return { providerRef: refundRef, status: 'SUCCEEDED' };
  }

  verifyWebhook(rawBody: string, signature: string): WebhookVerifyResult {
    const expected = createHmac('sha256', this.secret).update(rawBody).digest('hex');
    const valid = expected === signature;

    if (!valid) {
      return { valid: false, orderId: '', status: 'FAILED', providerRef: '', amountCents: 0 };
    }

    const payload = JSON.parse(rawBody) as {
      orderId: string;
      status: 'SUCCEEDED' | 'FAILED';
      providerRef: string;
      amountCents: number;
    };

    return {
      valid: true,
      orderId: payload.orderId,
      status: payload.status,
      providerRef: payload.providerRef,
      amountCents: payload.amountCents,
    };
  }
}
