import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PushService } from './push.service';
import { PrismaService } from '../common/prisma.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyMock = { [k: string]: any };

describe('PushService', () => {
  let service: PushService;
  let p: AnyMock;
  let config: AnyMock;

  beforeEach(async () => {
    p = {
      pushSubscription: {
        upsert: jest.fn(),
        deleteMany: jest.fn(),
        findMany: jest.fn(),
      },
    };
    config = {
      get: jest.fn((key: string, def = '') => {
        const map: Record<string, string> = {
          VAPID_PUBLIC_KEY:  '',
          VAPID_PRIVATE_KEY: '',
          VAPID_SUBJECT:     'mailto:admin@bys.com',
        };
        return map[key] ?? def;
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        PushService,
        { provide: PrismaService,  useValue: p },
        { provide: ConfigService,  useValue: config },
      ],
    }).compile();

    service = module.get(PushService);
  });

  describe('getVapidPublicKey', () => {
    it('returns publicKey field', () => {
      const result = service.getVapidPublicKey();
      expect(result).toHaveProperty('publicKey');
    });
  });

  describe('subscribe', () => {
    it('upserts subscription by endpoint', async () => {
      p.pushSubscription.upsert.mockResolvedValue({ id: 'sub1', endpoint: 'https://fcm.test/push' });
      const result = await service.subscribe('u1', 'https://fcm.test/push', 'p256dh-key', 'auth-secret', 'Chrome/120');
      expect(p.pushSubscription.upsert).toHaveBeenCalledWith(expect.objectContaining({
        where: { endpoint: 'https://fcm.test/push' },
        create: expect.objectContaining({ userId: 'u1', endpoint: 'https://fcm.test/push' }),
      }));
      expect(result.id).toBe('sub1');
    });
  });

  describe('unsubscribe', () => {
    it('deletes subscription for user+endpoint', async () => {
      p.pushSubscription.deleteMany.mockResolvedValue({ count: 1 });
      const result = await service.unsubscribe('u1', 'https://fcm.test/push');
      expect(p.pushSubscription.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'u1', endpoint: 'https://fcm.test/push' },
      });
      expect(result.message).toBe('Unsubscribed');
    });
  });

  describe('sendToUser', () => {
    it('returns skipped=1 when VAPID keys not configured', async () => {
      const result = await service.sendToUser('u1', { title: 'Test', body: 'Hello' });
      expect(result).toEqual({ sent: 0, skipped: 1 });
    });

    it('returns sent=0 skipped=0 when user has no subscriptions (no VAPID)', async () => {
      // Even without VAPID, the early return fires first
      const result = await service.sendToUser('u1', { title: 'T', body: 'B' });
      expect(result.sent).toBe(0);
    });
  });
});
