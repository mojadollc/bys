import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { PrismaService } from '../common/prisma.service';
import { FirebaseService } from '../common/firebase.service';
import { EmailService } from '../common/email.service';

jest.mock('../common/firebase.service', () => ({
  FirebaseService: class FirebaseService {},
}));

const mockPrisma = {
  user: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  referral: { create: jest.fn() },
  reward: { create: jest.fn() },
  notification: { create: jest.fn() },
  refreshToken: { create: jest.fn(), findUnique: jest.fn(), delete: jest.fn(), deleteMany: jest.fn() },
  emailVerification: { create: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
  passwordReset: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
};

const mockJwt = { sign: jest.fn().mockReturnValue('mock-access-token') };
const mockConfig = { get: jest.fn().mockReturnValue('test-secret') };
const mockFirebase = { verifyIdToken: jest.fn() };
const mockEmail = {
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  sendTicketReceipt: jest.fn().mockResolvedValue(undefined),
  sendGuestWelcome: jest.fn().mockResolvedValue(undefined),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService,   useValue: mockPrisma },
        { provide: JwtService,      useValue: mockJwt },
        { provide: ConfigService,   useValue: mockConfig },
        { provide: FirebaseService, useValue: mockFirebase },
        { provide: EmailService,    useValue: mockEmail },
      ],
    }).compile();
    service = module.get(AuthService);
    jest.clearAllMocks();
  });

  // ── Register ────────────────────────────────────────────────────────────────

  it('register throws ConflictException on duplicate email', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: '1' });
    await expect(service.register({ email: 'a@b.com', name: 'A', password: 'password1' }))
      .rejects.toThrow(ConflictException);
  });

  it('register creates user, welcome reward, notification and returns tokens', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const fakeUser = {
      id: 'u1', email: 'a@b.com', name: 'A', role: 'USER',
      isEmailVerified: false, referralCode: 'ref1', rewardPoints: 0,
      phone: null, avatarUrl: null, isTwoFactorEnabled: false,
      createdAt: new Date(), updatedAt: new Date(),
    };
    mockPrisma.user.create.mockResolvedValue(fakeUser);
    mockPrisma.user.update.mockResolvedValue(fakeUser);
    mockPrisma.reward.create.mockResolvedValue({});
    mockPrisma.notification.create.mockResolvedValue({});
    mockPrisma.emailVerification.create.mockResolvedValue({});
    mockPrisma.refreshToken.create.mockResolvedValue({});
    mockEmail.sendVerificationEmail.mockResolvedValue(undefined);

    const result = await service.register({ email: 'a@b.com', name: 'A', password: 'password1' });
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.user.email).toBe('a@b.com');
    expect(mockPrisma.reward.create).toHaveBeenCalledTimes(1);
  });

  // ── Login ───────────────────────────────────────────────────────────────────

  it('login throws UnauthorizedException for unknown email', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'x@y.com', password: 'pass' }))
      .rejects.toThrow(UnauthorizedException);
  });

  it('login throws UnauthorizedException for wrong password', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', passwordHash: '$2a$12$invalid' });
    await expect(service.login({ email: 'a@b.com', password: 'wrongpass' }))
      .rejects.toThrow(UnauthorizedException);
  });

  // ── Refresh ─────────────────────────────────────────────────────────────────

  it('refresh throws UnauthorizedException for missing token', async () => {
    mockPrisma.refreshToken.findUnique.mockResolvedValue(null);
    await expect(service.refresh({ refreshToken: 'bad' }))
      .rejects.toThrow(UnauthorizedException);
  });

  it('refresh throws UnauthorizedException for expired token', async () => {
    mockPrisma.refreshToken.findUnique.mockResolvedValue({ id: 'rt1', expiresAt: new Date(0), userId: 'u1' });
    mockPrisma.refreshToken.delete.mockResolvedValue({});
    await expect(service.refresh({ refreshToken: 'expired' }))
      .rejects.toThrow(UnauthorizedException);
  });

  // ── Verify Email ─────────────────────────────────────────────────────────────

  it('verifyEmail throws BadRequestException for invalid token', async () => {
    mockPrisma.emailVerification.findUnique.mockResolvedValue(null);
    await expect(service.verifyEmail({ token: 'bad' }))
      .rejects.toThrow(BadRequestException);
  });

  // ── Forgot Password ──────────────────────────────────────────────────────────

  it('forgotPassword returns success message even for unknown email', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const result = await service.forgotPassword({ email: 'unknown@x.com' });
    expect(result.message).toContain('reset link');
  });

  // ── Reset Password ───────────────────────────────────────────────────────────

  it('resetPassword throws BadRequestException for invalid token', async () => {
    mockPrisma.passwordReset.findUnique.mockResolvedValue(null);
    await expect(service.resetPassword({ token: 'bad', password: 'newpass1' }))
      .rejects.toThrow(BadRequestException);
  });

  // ── Change Password ──────────────────────────────────────────────────────────

  it('changePassword throws BadRequestException for wrong current password', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', passwordHash: '$2a$12$invalid' });
    await expect(service.changePassword('u1', { currentPassword: 'wrong', newPassword: 'newpass1' }))
      .rejects.toThrow(BadRequestException);
  });
});
