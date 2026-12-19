import { Controller, Get, Post, Body, UseGuards, HttpCode, HttpStatus, Req } from '@nestjs/common';
import { Request } from 'express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { EmailService } from '../common/email.service';
import {
  RegisterDto, LoginDto, RefreshTokenDto,
  VerifyEmailDto, ForgotPasswordDto, ResetPasswordDto, ChangePasswordDto,
  FirebaseVerifyEmailDto, FirebaseVerifyPhoneDto, GuestLoginDto,
  PhoneVerifyOtpDto, PinLoginDto, SetPinDto, ResetPinDto, SaveFcmTokenDto, PhoneCheckDto,
} from './auth.dto';
import { JwtAuthGuard, CurrentUser } from './jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailService: EmailService,
  ) {}

  /** Extract real client IP, respecting X-Forwarded-For from nginx proxy */
  private getIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) return (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
    return req.socket?.remoteAddress ?? req.ip ?? '';
  }

  @Post('guest')
  @HttpCode(HttpStatus.OK)
  guestLogin(@Req() req: Request, @Body() dto: GuestLoginDto) {
    return this.authService.guestLogin(dto, this.getIp(req));
  }

  @Post('upgrade-guest')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  upgradeGuest(@CurrentUser() user: { id: string }, @Body() body: { password: string }) {
    return this.authService.upgradeGuest(user.id, body.password);
  }

  @Post('register')
  register(@Req() req: Request, @Body() dto: RegisterDto) {
    return this.authService.register(dto, this.getIp(req));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Req() req: Request, @Body() dto: LoginDto) {
    return this.authService.login(dto, this.getIp(req));
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Post('resend-verification')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  resendVerification(@CurrentUser() user: { id: string }) {
    return this.authService.resendVerificationEmail(user.id);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  changePassword(@CurrentUser() user: { id: string }, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user.id, dto);
  }

  @Post('firebase/verify-email')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  verifyFirebaseEmail(@CurrentUser() user: { id: string }, @Body() dto: FirebaseVerifyEmailDto) {
    return this.authService.verifyFirebaseEmail(user.id, dto);
  }

  @Post('firebase/verify-phone')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  verifyFirebasePhone(@CurrentUser() user: { id: string }, @Body() dto: FirebaseVerifyPhoneDto) {
    return this.authService.verifyFirebasePhone(user.id, dto);
  }

  @Post('test-email/verification')
  @HttpCode(HttpStatus.OK)
  async testVerificationEmail(@Body() body: { email: string; name: string }) {
    await this.emailService.sendVerificationEmail({
      toEmail: body.email,
      toName: body.name,
      verifyUrl: 'https://myluckywheels.com/auth/verify-email?token=test-preview-token',
    });
    return { message: `Verification email sent to ${body.email}` };
  }

  @Post('test-email/receipt')
  @HttpCode(HttpStatus.OK)
  async testReceiptEmail(@Body() body: { email: string; name: string; paymentMethod?: string }) {
    await this.emailService.sendTicketReceipt({
      toEmail:         body.email,
      toName:          body.name,
      raffleTitle:     'MyLuckyWheels — Grand Draw 2026',
      tickets: [
        { ticketNumber: 4821, slotNumber: 4821, amountCents: 50000 },
        { ticketNumber: 4822, slotNumber: 4822, amountCents: 50000 },
      ],
      feeCents:        3200,
      grandTotalCents: 103200,
      purchasedAt:     new Date(),
      drawDate:        new Date('2026-12-31T10:00:00+08:00'),
      dashboardUrl:    'https://myluckywheels.com/dashboard/orders?payment=success',
      paymentMethod:   body.paymentMethod ?? 'qr_ph',
    });
    return { message: `Receipt email sent to ${body.email}` };
  }

  @Get('firebase/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  firebaseStatus() {
    const configured = !!(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
    return { configured, projectId: process.env.FIREBASE_PROJECT_ID ?? null };
  }

  // ── Phone + PIN ──────────────────────────────────────────────────────────────

  @Post('phone/check')
  @HttpCode(HttpStatus.OK)
  checkPhone(@Body() dto: PhoneCheckDto) {
    return this.authService.checkPhone(dto);
  }

  @Post('phone/verify-otp')
  @HttpCode(HttpStatus.OK)
  verifyPhoneOtp(@Req() req: Request, @Body() dto: PhoneVerifyOtpDto) {
    return this.authService.verifyPhoneOtp(dto, this.getIp(req));
  }

  @Post('phone/login')
  @HttpCode(HttpStatus.OK)
  pinLogin(@Req() req: Request, @Body() dto: PinLoginDto) {
    return this.authService.pinLogin(dto, this.getIp(req));
  }

  @Post('phone/set-pin')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  setPin(@CurrentUser() user: { id: string }, @Body() dto: SetPinDto) {
    return this.authService.setPin(user.id, dto);
  }

  @Post('phone/reset-pin')
  @HttpCode(HttpStatus.OK)
  resetPin(@Body() dto: ResetPinDto) {
    return this.authService.resetPin(dto);
  }

  @Post('fcm/token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  saveFcmToken(@CurrentUser() user: { id: string }, @Body() dto: SaveFcmTokenDto) {
    return this.authService.saveFcmToken(user.id, dto);
  }
}
