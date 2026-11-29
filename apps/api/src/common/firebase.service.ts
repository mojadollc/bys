import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApps, deleteApp, cert, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: App | null = null;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    void this.tryInit();
  }

  async tryInit() {
    const projectId   = process.env['FIREBASE_PROJECT_ID'];
    const clientEmail = process.env['FIREBASE_CLIENT_EMAIL'];
    // Support both real newlines and escaped \n from .env file
    const privateKey  = process.env['FIREBASE_PRIVATE_KEY']
      ?.replace(/\\n/g, '\n')
      .replace(/^"|"$/g, ''); // strip surrounding quotes if dotenv didn't

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn('Firebase Admin not configured — OTP verification disabled');
      this.app = null;
      return;
    }

    // Delete existing app so we can re-initialise with new credentials
    const existing = getApps();
    if (existing.length) {
      try { await deleteApp(existing[0]!); } catch { /* already deleted */ }
    }

    try {
      this.app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
      this.logger.log(`Firebase Admin initialised (project: ${projectId})`);
    } catch (err) {
      this.logger.error(`Firebase Admin init failed: ${err}`);
      this.app = null;
      throw err;
    }
  }

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!this.app) throw new Error('Firebase Admin not initialised');
    return getAuth(this.app).verifyIdToken(idToken);
  }
}
