import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApps, deleteApp, cert, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getMessaging } from 'firebase-admin/messaging';

const APP_NAME = 'bys-admin';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private ready = false;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    void this.tryInit();
  }

  async tryInit() {
    const projectId   = process.env['FIREBASE_PROJECT_ID'];
    const clientEmail = process.env['FIREBASE_CLIENT_EMAIL'];
    const privateKey  = process.env['FIREBASE_PRIVATE_KEY']
      ?.replace(/\\n/g, '\n')
      .replace(/^"|"$/g, '');

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn('Firebase Admin not configured — OTP + FCM disabled');
      this.ready = false;
      return;
    }

    const existing = getApps().find((a) => a.name === APP_NAME);
    if (existing) {
      try { await deleteApp(existing); } catch { /* ignore */ }
    }

    try {
      initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }, APP_NAME);
      this.ready = true;
      this.logger.log(`Firebase Admin initialised (project: ${projectId})`);
    } catch (err) {
      this.logger.error(`Firebase Admin init failed: ${err}`);
      this.ready = false;
      throw err;
    }
  }

  private getApp(): App {
    const app = getApps().find((a) => a.name === APP_NAME);
    if (!app) throw new Error('Firebase app not found');
    return app;
  }

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!this.ready) throw new Error('Firebase Admin not initialised');
    return getAuth(this.getApp()).verifyIdToken(idToken);
  }

  // ── FCM: send push notification to a single device token ──────────────────

  async sendPush(fcmToken: string, title: string, body: string, data?: Record<string, string>): Promise<boolean> {
    if (!this.ready) {
      this.logger.warn('FCM not ready — skipping push');
      return false;
    }
    try {
      await getMessaging(this.getApp()).send({
        token: fcmToken,
        notification: { title, body },
        data,
        android:  { priority: 'high', notification: { sound: 'default', clickAction: 'FLUTTER_NOTIFICATION_CLICK' } },
        webpush:  { notification: { icon: '/icons/icon-192.png', badge: '/icons/icon-96.png', requireInteraction: false }, fcmOptions: { link: data?.url ?? '/' } },
        apns:     { payload: { aps: { sound: 'default', badge: 1 } } },
      });
      return true;
    } catch (err: unknown) {
      // Token expired / unregistered — caller should delete it
      const code = (err as { code?: string })?.code;
      if (code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token') {
        return false;
      }
      this.logger.warn(`FCM send failed: ${err}`);
      return false;
    }
  }

  // ── FCM: send to multiple tokens, returns stale tokens to delete ───────────

  async sendPushMulti(tokens: string[], title: string, body: string, data?: Record<string, string>): Promise<string[]> {
    if (!this.ready || !tokens.length) return [];
    const stale: string[] = [];
    await Promise.all(
      tokens.map(async (token) => {
        const ok = await this.sendPush(token, title, body, data);
        if (!ok) stale.push(token);
      }),
    );
    return stale;
  }
}
