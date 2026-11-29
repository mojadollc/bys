import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma.service';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private readonly vapidPublicKey: string;
  private readonly vapidPrivateKey: string;
  private readonly vapidSubject: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.vapidPublicKey  = this.config.get('VAPID_PUBLIC_KEY', '');
    this.vapidPrivateKey = this.config.get('VAPID_PRIVATE_KEY', '');
    this.vapidSubject    = this.config.get('VAPID_SUBJECT', 'mailto:admin@bys.com');
  }

  getVapidPublicKey() {
    return { publicKey: this.vapidPublicKey };
  }

  async subscribe(
    userId: string,
    endpoint: string,
    p256dh: string,
    auth: string,
    userAgent?: string,
  ) {
    return this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId, endpoint, p256dh, auth, userAgent },
      update: { userId, p256dh, auth, userAgent },
    });
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });
    return { message: 'Unsubscribed' };
  }

  async sendToUser(userId: string, payload: PushPayload) {
    if (!this.vapidPublicKey || !this.vapidPrivateKey) {
      this.logger.warn('VAPID keys not configured — push notifications disabled');
      return { sent: 0, skipped: 1 };
    }

    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    if (subs.length === 0) return { sent: 0, skipped: 0 };

    // Dynamic import of web-push (optional dep — graceful degradation if absent)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let webpush: any = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      webpush = require('web-push');
      webpush.setVapidDetails(this.vapidSubject, this.vapidPublicKey, this.vapidPrivateKey);
    } catch {
      this.logger.warn('web-push package not installed — push notifications disabled');
      return { sent: 0, skipped: subs.length };
    }

    let sent = 0;
    const stale: string[] = [];

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush!.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify(payload),
          );
          sent++;
        } catch (err: unknown) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) stale.push(sub.endpoint);
          else this.logger.warn(`Push failed for ${sub.endpoint}: ${String(err)}`);
        }
      }),
    );

    // Clean up expired subscriptions
    if (stale.length > 0) {
      await this.prisma.pushSubscription.deleteMany({ where: { endpoint: { in: stale } } });
    }

    return { sent, stale: stale.length };
  }
}
