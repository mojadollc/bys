import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApps, deleteApp, cert } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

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
      this.logger.warn('Firebase Admin not configured — OTP verification disabled');
      this.ready = false;
      return;
    }

    // Delete named app if it already exists so we can re-init with fresh creds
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

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!this.ready) throw new Error('Firebase Admin not initialised');
    const app = getApps().find((a) => a.name === APP_NAME);
    if (!app) throw new Error('Firebase app not found');
    return getAuth(app).verifyIdToken(idToken);
  }
}
