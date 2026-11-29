import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: App | null = null;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    const projectId   = this.config.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.config.get<string>('FIREBASE_CLIENT_EMAIL');
    const privateKey  = this.config.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn('Firebase Admin not configured — OTP verification disabled');
      return;
    }

    const existing = getApps();
    this.app = existing.length
      ? existing[0]!
      : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  }

  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!this.app) throw new Error('Firebase Admin not initialised');
    return getAuth(this.app).verifyIdToken(idToken);
  }
}
