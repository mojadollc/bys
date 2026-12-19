import {
  Injectable, UnauthorizedException, ConflictException,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma.service';
import { FirebaseService } from '../common/firebase.service';
import { EmailService } from '../common/email.service';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import {
  RegisterDto, LoginDto, RefreshTokenDto,
  VerifyEmailDto, ForgotPasswordDto, ResetPasswordDto, ChangePasswordDto,
  FirebaseVerifyEmailDto, FirebaseVerifyPhoneDto, GuestLoginDto,
  PhoneVerifyOtpDto, PinLoginDto, SetPinDto, ResetPinDto, SaveFcmTokenDto, PhoneCheckDto,
} from './auth.dto';

const SAFE_USER = {
  id: true, email: true, name: true, role: true,
  phone: true, avatarUrl: true, isEmailVerified: true, isPhoneVerified: true,
  isTwoFactorEnabled: true, referralCode: true, rewardPoints: true,
  lastIp: true, lastCity: true, lastCountry: true,
  lastLatitude: true, lastLongitude: true, lastSeenAt: true,
  createdAt: true, updatedAt: true,
} as const;

/** Normalize PH phone to E.164 (+63XXXXXXXXXX) */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length === 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `+63${digits.slice(1)}`;
  if (digits.length === 10) return `+63${digits}`;
  // Already E.164 or unknown — return with + prefix
  return raw.startsWith('+') ? raw : `+${digits}`;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private firebase: FirebaseService,
    private email: EmailService,
  ) {}

  // ── Guest Login ─────────────────────────────────────────────────────────────
  // Creates a guest account (or returns existing guest) with just name + email.
  // Guest accounts have isGuest=true and a random password they never need to know.
  // They can upgrade to a full account later by setting a password.

  async guestLogin(dto: GuestLoginDto, ip = '') {
    // Look up by phone first (primary), then email
    const existing = dto.phone
      ? await this.prisma.user.findUnique({ where: { phone: normalizePhone(dto.phone) } })
      : dto.email
      ? await this.prisma.user.findUnique({ where: { email: dto.email } })
      : null;

    if (existing) {
      if (!existing.isGuest) {
        throw new ConflictException('An account with this phone already exists. Please sign in.');
      }
      // Update email if now provided and not yet set
      if (dto.email && !existing.email) {
        await this.prisma.user.update({ where: { id: existing.id }, data: { email: dto.email } });
      }
      const safeUser = await this.prisma.user.findUnique({ where: { id: existing.id }, select: { ...SAFE_USER, isGuest: true } });
      const tokens = await this.generateTokens(existing.id, existing.email ?? existing.phone!, existing.role);
      if (ip) this.recordIp(existing.id, ip);
      return { user: safeUser, ...tokens, isNewGuest: false };
    }

    const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
    const phone = dto.phone ? normalizePhone(dto.phone) : null;

    const user = await this.prisma.user.create({
      data: { email: dto.email ?? null, name: dto.name, phone, passwordHash, isGuest: true },
      select: { ...SAFE_USER, isGuest: true },
    });

    const tokens = await this.generateTokens(user.id, user.email ?? user.phone!, user.role);
    if (ip) this.recordIp(user.id, ip);

    // Send password-setup link only if email provided
    if (user.email) {
      const setupToken = randomBytes(32).toString('hex');
      await this.prisma.passwordReset.create({
        data: { email: user.email, token: setupToken, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) },
      });
      const webUrl = this.config.get<string>('WEB_URL', 'https://myluckywheels.com');
      this.email.sendGuestWelcome({
        toEmail: user.email,
        toName: user.name,
        setupUrl: `${webUrl}/auth/reset-password?token=${setupToken}`,
        dashboardUrl: `${webUrl}/dashboard`,
      }).catch(() => {});
    }

    return { user, ...tokens, isNewGuest: true };
  }

  // ── Upgrade Guest → Full Account ────────────────────────────────────────────

  async upgradeGuest(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.isGuest) throw new BadRequestException('Account is already a full account');
    if (password.length < 8) throw new BadRequestException('Password must be at least 8 characters');

    const passwordHash = await bcrypt.hash(password, 12);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { isGuest: false, passwordHash },
      select: { ...SAFE_USER, isGuest: true },
    });

    // Welcome reward for upgrading
    await this.prisma.reward.create({
      data: { userId, type: 'WELCOME_BONUS', points: 50, description: 'Welcome to MyLuckyWheels! Account upgraded.' },
    });
    await this.prisma.user.update({ where: { id: userId }, data: { rewardPoints: { increment: 50 } } });

    return { user: updated, message: 'Account upgraded successfully' };
  }

  // ── Register ────────────────────────────────────────────────────────────────

  async register(dto: RegisterDto, ip = '') {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email: dto.email, name: dto.name, passwordHash },
      select: SAFE_USER,
    });

    // Handle referral
    if (dto.referralCode) {
      const referrer = await this.prisma.user.findUnique({ where: { referralCode: dto.referralCode } });
      if (referrer && referrer.id !== user.id) {
        await this.prisma.referral.create({
          data: { referrerId: referrer.id, referredId: user.id },
        });
        await this.prisma.reward.create({
          data: { userId: referrer.id, type: 'REFERRAL_BONUS', points: 100, description: `Referral bonus for inviting ${user.name}` },
        });
        await this.prisma.user.update({ where: { id: referrer.id }, data: { rewardPoints: { increment: 100 } } });
        await this.createNotification(referrer.id, 'REFERRAL_JOINED', 'New Referral!', `${user.name} joined using your referral code. +100 points awarded.`);
      }
    }

    // Welcome reward
    await this.prisma.reward.create({
      data: { userId: user.id, type: 'WELCOME_BONUS', points: 50, description: 'Welcome to BYS!' },
    });
    await this.prisma.user.update({ where: { id: user.id }, data: { rewardPoints: { increment: 50 } } });

    // Email verification token
    const verifyToken = randomBytes(32).toString('hex');
    await this.prisma.emailVerification.create({
      data: { email: user.email!, token: verifyToken, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    const webUrl = this.config.get<string>('WEB_URL', 'https://myluckywheels.com');
    this.email.sendVerificationEmail({
      toEmail: user.email!,
      toName: user.name,
      verifyUrl: `${webUrl}/auth/verify-email?token=${verifyToken}`,
    }).catch(() => {});

    await this.createNotification(user.id, 'ACCOUNT_VERIFIED', 'Welcome to MyLuckyWheels!', 'Your account has been created. Please verify your email.');

    const tokens = await this.generateTokens(user.id, user.email!, user.role);
    if (ip) this.recordIp(user.id, ip);
    return { user, ...tokens, verifyToken };
  }

  // ── Login ───────────────────────────────────────────────────────────────────

  async login(dto: LoginDto, ip = '') {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const safeUser = await this.prisma.user.findUnique({ where: { id: user.id }, select: SAFE_USER });
    const tokens = await this.generateTokens(user.id, user.email!, user.role);
    if (ip) this.recordIp(user.id, ip);
    return { user: safeUser, ...tokens };
  }

  // ── Refresh ─────────────────────────────────────────────────────────────────

  async refresh(dto: RefreshTokenDto) {
    const stored = await this.prisma.refreshToken.findUnique({ where: { token: dto.refreshToken } });
    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await this.prisma.refreshToken.delete({ where: { id: stored.id } });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const user = await this.prisma.user.findUnique({ where: { id: stored.userId }, select: SAFE_USER });
    if (!user) throw new UnauthorizedException();
    await this.prisma.refreshToken.delete({ where: { id: stored.id } });
    const tokens = await this.generateTokens(user.id, user.email ?? user.phone!, user.role);
    return { user, ...tokens };
  }

  // ── Logout ──────────────────────────────────────────────────────────────────

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    return { message: 'Logged out' };
  }

  // ── Resend Verification Email ────────────────────────────────────────────────

  async resendVerificationEmail(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.email) throw new BadRequestException('No email address on this account');
    if (user.isEmailVerified) throw new BadRequestException('Email is already verified');

    // Invalidate any existing tokens for this email
    await this.prisma.emailVerification.deleteMany({ where: { email: user.email } });

    const verifyToken = randomBytes(32).toString('hex');
    await this.prisma.emailVerification.create({
      data: { email: user.email, token: verifyToken, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    const webUrl = this.config.get<string>('WEB_URL', 'https://myluckywheels.com');
    await this.email.sendVerificationEmail({
      toEmail: user.email,
      toName: user.name,
      verifyUrl: `${webUrl}/auth/verify-email?token=${verifyToken}`,
    });

    return { message: 'Verification email sent' };
  }

  // ── Verify Email ────────────────────────────────────────────────────────────

  async verifyEmail(dto: VerifyEmailDto) {
    const record = await this.prisma.emailVerification.findUnique({ where: { token: dto.token } });
    if (!record || record.expiresAt < new Date()) throw new BadRequestException('Invalid or expired verification token');

    await this.prisma.user.update({ where: { email: record.email }, data: { isEmailVerified: true } });
    await this.prisma.emailVerification.delete({ where: { id: record.id } });
    await this.createNotification(
      (await this.prisma.user.findUnique({ where: { email: record.email }, select: { id: true } }))!.id,
      'ACCOUNT_VERIFIED', 'Email Verified', 'Your email address has been verified successfully.',
    );
    return { message: 'Email verified' };
  }

  // ── Forgot Password ─────────────────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) return { message: 'If that email exists, a reset link has been sent.' };

    const token = randomBytes(32).toString('hex');
    await this.prisma.passwordReset.create({
      data: { email: dto.email, token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    const webUrl = this.config.get<string>('WEB_URL', 'https://myluckywheels.com');
    this.email.sendPasswordResetEmail({
      toEmail:  user.email!,
      toName:   user.name,
      resetUrl: `${webUrl}/auth/reset-password?token=${token}`,
    }).catch(() => {});
    return { message: 'If that email exists, a reset link has been sent.' };
  }

  // ── Reset Password ──────────────────────────────────────────────────────────

  async resetPassword(dto: ResetPasswordDto) {
    const record = await this.prisma.passwordReset.findUnique({ where: { token: dto.token } });
    if (!record || record.used || record.expiresAt < new Date()) throw new BadRequestException('Invalid or expired reset token');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    // Also clear isGuest flag — guest setting their password becomes a full account
    await this.prisma.user.update({ where: { email: record.email }, data: { passwordHash, isGuest: false } });
    await this.prisma.passwordReset.update({ where: { id: record.id }, data: { used: true } });
    await this.prisma.refreshToken.deleteMany({ where: { user: { email: record.email } } });

    const user = await this.prisma.user.findUnique({ where: { email: record.email }, select: { id: true } });
    if (user) await this.createNotification(user.id, 'PASSWORD_CHANGED', 'Password Set', 'Your password has been set. Welcome to MyLuckyWheels!');
    return { message: 'Password reset successfully' };
  }

  // ── Change Password ─────────────────────────────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException();
    if (!user.passwordHash) throw new BadRequestException('No password set on this account');
    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Current password is incorrect');
    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
    await this.createNotification(userId, 'PASSWORD_CHANGED', 'Password Changed', 'Your password was changed successfully.');
    return { message: 'Password changed' };
  }

  // ── Phone Check — returns whether OTP is required ────────────────────────

  async checkPhone(dto: PhoneCheckDto) {
    const phone = normalizePhone(dto.phone);
    const user = await this.prisma.user.findUnique({ where: { phone }, select: { isPhoneVerified: true, pin: true } });
    // requiresOtp = true if new user OR phone not yet verified
    return { requiresOtp: !user?.isPhoneVerified, hasPin: !!user?.pin };
  }

  // ── Phone OTP — Verify & Register/Login ──────────────────────────────────

  async verifyPhoneOtp(dto: PhoneVerifyOtpDto, ip = '') {
    const decoded = await this.firebase.verifyIdToken(dto.idToken).catch(() => {
      throw new BadRequestException('Invalid Firebase token');
    });
    const firebasePhone = decoded.phone_number;
    if (!firebasePhone) throw new BadRequestException('No phone number in Firebase token');

    const phone = normalizePhone(firebasePhone);
    let user = await this.prisma.user.findUnique({ where: { phone } });

    if (user) {
      // Existing user — mark phone verified, return tokens
      if (!user.isPhoneVerified) {
        await this.prisma.user.update({ where: { id: user.id }, data: { isPhoneVerified: true } });
      }
    } else {
      // New user — create with phone as primary
      user = await this.prisma.user.create({
        data: { phone, name: dto.name, isPhoneVerified: true },
      });
      if (dto.referralCode) {
        const referrer = await this.prisma.user.findUnique({ where: { referralCode: dto.referralCode } });
        if (referrer && referrer.id !== user.id) {
          await this.prisma.referral.create({ data: { referrerId: referrer.id, referredId: user.id } });
          await this.prisma.reward.create({ data: { userId: referrer.id, type: 'REFERRAL_BONUS', points: 100, description: `Referral bonus for inviting ${user.name}` } });
          await this.prisma.user.update({ where: { id: referrer.id }, data: { rewardPoints: { increment: 100 } } });
        }
      }
      await this.prisma.reward.create({ data: { userId: user.id, type: 'WELCOME_BONUS', points: 50, description: 'Welcome to MyLuckyWheels!' } });
      await this.prisma.user.update({ where: { id: user.id }, data: { rewardPoints: { increment: 50 } } });
    }

    const safeUser = await this.prisma.user.findUnique({ where: { id: user.id }, select: SAFE_USER });
    const tokens = await this.generateTokens(user.id, user.email ?? user.phone!, user.role);
    if (ip) this.recordIp(user.id, ip);
    return { user: safeUser, ...tokens, isNew: !user.pin };
  }

  // ── PIN Login ────────────────────────────────────────────────────────────────

  async pinLogin(dto: PinLoginDto, ip = '') {
    const phone = normalizePhone(dto.phone);
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user || !user.pin) throw new UnauthorizedException('Invalid phone or PIN');
    if (!user.isPhoneVerified) throw new UnauthorizedException('Phone not verified');

    const valid = await bcrypt.compare(dto.pin, user.pin);
    if (!valid) throw new UnauthorizedException('Invalid phone or PIN');

    const safeUser = await this.prisma.user.findUnique({ where: { id: user.id }, select: SAFE_USER });
    const tokens = await this.generateTokens(user.id, user.email ?? phone, user.role);
    if (ip) this.recordIp(user.id, ip);
    return { user: safeUser, ...tokens };
  }

  // ── Set PIN ──────────────────────────────────────────────────────────────────

  async setPin(userId: string, dto: SetPinDto) {
    const pin = await bcrypt.hash(dto.pin, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { pin } });
    return { message: 'PIN set' };
  }

  // ── Reset PIN (via Firebase OTP re-verify) ───────────────────────────────────

  async resetPin(dto: ResetPinDto) {
    const decoded = await this.firebase.verifyIdToken(dto.idToken).catch(() => {
      throw new BadRequestException('Invalid Firebase token');
    });
    const phone = normalizePhone(decoded.phone_number ?? '');
    if (!phone) throw new BadRequestException('No phone in token');

    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) throw new NotFoundException('User not found');

    const pin = await bcrypt.hash(dto.newPin, 10);
    await this.prisma.user.update({ where: { id: user.id }, data: { pin, isPhoneVerified: true } });
    await this.prisma.refreshToken.deleteMany({ where: { userId: user.id } });
    return { message: 'PIN reset' };
  }

  // ── Save FCM Token ───────────────────────────────────────────────────────────

  async saveFcmToken(userId: string, dto: SaveFcmTokenDto) {
    await this.prisma.fcmToken.upsert({
      where: { token: dto.token },
      update: { userId, userAgent: dto.userAgent },
      create: { userId, token: dto.token, userAgent: dto.userAgent },
    });
    return { message: 'FCM token saved' };
  }

  // ── Firebase OTP — Email ────────────────────────────────────────────────────

  async verifyFirebaseEmail(userId: string, dto: FirebaseVerifyEmailDto) {
    const decoded = await this.firebase.verifyIdToken(dto.idToken).catch((err) => {
      throw new BadRequestException(`Invalid Firebase token: ${err?.message ?? err}`);
    });
    if (!decoded.email_verified) throw new BadRequestException('Email not verified in Firebase token');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException();
    if (decoded.email !== user.email) throw new BadRequestException('Token email does not match account email');

    await this.prisma.user.update({ where: { id: userId }, data: { isEmailVerified: true } });
    await this.createNotification(userId, 'ACCOUNT_VERIFIED', 'Email Verified', 'Your email address has been verified successfully.');
    return { message: 'Email verified' };
  }

  // ── Firebase OTP — Phone ────────────────────────────────────────────────────

  async verifyFirebasePhone(userId: string, dto: FirebaseVerifyPhoneDto) {
    const decoded = await this.firebase.verifyIdToken(dto.idToken).catch(() => {
      throw new BadRequestException('Invalid Firebase token');
    });
    const firebasePhone = decoded.phone_number;
    if (!firebasePhone) throw new BadRequestException('No phone number in Firebase token');
    if (firebasePhone !== dto.phone) throw new BadRequestException('Phone number mismatch');

    await this.prisma.user.update({ where: { id: userId }, data: { phone: dto.phone } });
    await this.createNotification(userId, 'ACCOUNT_VERIFIED', 'Phone Verified', `Your phone number ${dto.phone} has been verified.`);
    return { message: 'Phone verified' };
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  /** Resolve IP → geo via ip-api.com (free, no key needed, 45 req/min) */
  private async resolveGeo(ip: string): Promise<{ city?: string; country?: string; lat?: number; lon?: number }> {
    try {
      // Skip private/loopback IPs
      if (!ip || ip === '::1' || ip.startsWith('127.') || ip.startsWith('192.168.') || ip.startsWith('10.')) return {};
      const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,city,country,lat,lon`, { signal: AbortSignal.timeout(3000) });
      const data = await res.json() as { status: string; city?: string; country?: string; lat?: number; lon?: number };
      if (data.status !== 'success') return {};
      return { city: data.city, country: data.country, lat: data.lat, lon: data.lon };
    } catch { return {}; }
  }

  /** Fire-and-forget: save IP + geo to user record */
  private recordIp(userId: string, ip: string) {
    this.resolveGeo(ip).then((geo) =>
      this.prisma.user.update({
        where: { id: userId },
        data: {
          lastIp: ip,
          lastCity: geo.city,
          lastCountry: geo.country,
          lastLatitude: geo.lat,
          lastLongitude: geo.lon,
          lastSeenAt: new Date(),
        } as never,
      })
    ).catch(() => {});
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const secret = this.config.get<string>('JWT_SECRET', 'bys-dev-secret-change-in-prod');
    const accessToken = this.jwt.sign(
      { sub: userId, email, role },
      { secret, expiresIn: '15m' },
    );
    const rawRefresh = randomBytes(40).toString('hex');
    await this.prisma.refreshToken.create({
      data: { token: rawRefresh, userId, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });
    return { accessToken, refreshToken: rawRefresh };
  }

  private async createNotification(userId: string, type: any, title: string, body: string) {
    await this.prisma.notification.create({ data: { userId, type, title, body } });
  }
}
