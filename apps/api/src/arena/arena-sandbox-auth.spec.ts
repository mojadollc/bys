import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'net';
import { ArenaAdminController } from './arena.controller';
import { ArenaService } from './arena.service';
import { AdminOrSubAdminGuard } from '../auth/roles.guard';
import { JwtStrategy } from '../auth/jwt.strategy';
import { PrismaService } from '../common/prisma.service';

describe('sandbox seed authorization', () => {
  let app: INestApplication;
  let url: string;
  const secret = 'sandbox-auth-test-secret';
  const jwt = new JwtService({ secret });
  const seedSandbox = jest.fn().mockResolvedValue({ message: 'seeded' });
  const users: Record<string, { id: string; email: string; role: string }> = {
    admin: { id: 'admin', email: 'admin@example.test', role: 'ADMIN' },
    user: { id: 'user', email: 'user@example.test', role: 'USER' },
    denied: { id: 'denied', email: 'denied@example.test', role: 'SUB_ADMIN' },
    allowed: { id: 'allowed', email: 'allowed@example.test', role: 'SUB_ADMIN' },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      controllers: [ArenaAdminController],
      providers: [
        JwtStrategy,
        AdminOrSubAdminGuard,
        { provide: ArenaService, useValue: { seedSandbox } },
        { provide: ConfigService, useValue: { get: () => secret } },
        { provide: PrismaService, useValue: {
          user: { findUnique: jest.fn(({ where }) => Promise.resolve(users[where.id] ?? null)) },
          subAdminPermission: { findUnique: jest.fn(({ where }) => Promise.resolve({
            permissions: where.userId === 'allowed' ? ['arena'] : ['raffles'],
          })) },
        } },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    url = `http://127.0.0.1:${address.port}/admin/arena/sandbox/seed`;
  });

  afterAll(async () => { await app?.close(); });
  beforeEach(() => seedSandbox.mockClear());

  async function request(userId?: string) {
    const token = userId ? await jwt.signAsync({ sub: userId, email: users[userId].email, role: users[userId].role }) : undefined;
    return fetch(url, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {} });
  }

  it.each([
    [undefined, 401],
    ['user', 403],
    ['denied', 403],
  ])('rejects unauthorized caller %s', async (userId, status) => {
    const response = await request(userId);
    expect(response.status).toBe(status);
    expect(seedSandbox).not.toHaveBeenCalled();
  });

  it.each(['admin', 'allowed'])('allows an authorized %s', async (userId) => {
    const response = await request(userId);
    expect(response.status).toBe(201);
    expect(seedSandbox).toHaveBeenCalledWith(expect.objectContaining({ adminId: userId }));
  });
});
