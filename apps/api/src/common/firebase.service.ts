import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app!: admin.app.App;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    if (admin.apps.length) {
      this.app = admin.apps[0]!;
      return;
    }
    const projectId     = this.config.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail   = this.config.get<string>('FIREBASE_CLIENT_EMAIL');
    const privateKey    = this.config.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
      this.logger.warn('Firebase Admin not configured — OTP verification disabled');
      return;
    }

    this.app = admin.initializeApp({
      credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
    });
  }

  async verifyIdToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    if (!this.app) throw new Error('Firebase Admin not initialised');
    return admin.auth(this.app).verifyIdToken(idToken);
  }
}
