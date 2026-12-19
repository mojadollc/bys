import { IsEmail, IsString, MinLength, IsOptional, Length, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ── Existing email/password DTOs (kept for Option A — admin backward compat) ──

export class GuestLoginDto {
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsEmail() @IsOptional() email?: string;
  @ApiPropertyOptional() @IsString() @IsOptional() phone?: string;
}

export class RegisterDto {
  @ApiProperty() @IsEmail()              email!: string;
  @ApiProperty() @IsString()             name!: string;
  @ApiProperty() @IsString() @MinLength(8) password!: string;
  @ApiPropertyOptional() @IsString() @IsOptional() referralCode?: string;
}

export class LoginDto {
  @ApiProperty() @IsEmail()   email!: string;
  @ApiProperty() @IsString()  password!: string;
}

export class RefreshTokenDto {
  @ApiProperty() @IsString() refreshToken!: string;
}

export class VerifyEmailDto {
  @ApiProperty() @IsString() token!: string;
}

export class ForgotPasswordDto {
  @ApiProperty() @IsEmail() email!: string;
}

export class ResetPasswordDto {
  @ApiProperty() @IsString()             token!: string;
  @ApiProperty() @IsString() @MinLength(8) password!: string;
}

export class ChangePasswordDto {
  @ApiProperty() @IsString()             currentPassword!: string;
  @ApiProperty() @IsString() @MinLength(8) newPassword!: string;
}

export class FirebaseVerifyEmailDto {
  @ApiProperty({ description: 'Firebase ID token after email link sign-in' })
  @IsString() idToken!: string;
}

export class FirebaseVerifyPhoneDto {
  @ApiProperty({ description: 'Firebase ID token after phone OTP sign-in' })
  @IsString() idToken!: string;
  @ApiProperty({ description: 'E.164 phone number confirmed by Firebase' })
  @IsString() phone!: string;
}

// ── New phone-primary DTOs ────────────────────────────────────────────────────

export class PhoneSendOtpDto {
  @ApiProperty({ example: '09171234567', description: 'PH mobile number (local or E.164)' })
  @IsString()
  phone!: string;
}

export class PhoneCheckDto {
  @ApiProperty({ example: '09171234567' })
  @IsString()
  phone!: string;
}

export class PhoneVerifyOtpDto {
  @ApiProperty({ description: 'Firebase ID token returned after phone OTP verification' })
  @IsString() idToken!: string;

  @ApiProperty({ example: 'Juan dela Cruz' })
  @IsString() name!: string;

  @ApiPropertyOptional({ description: 'Referral code' })
  @IsString() @IsOptional() referralCode?: string;
}

export class PinLoginDto {
  @ApiProperty({ example: '09171234567' })
  @IsString() phone!: string;

  @ApiProperty({ example: '1234', description: '4-digit PIN' })
  @IsString() @Length(4, 4) @Matches(/^\d{4}$/) pin!: string;
}

export class SetPinDto {
  @ApiProperty({ example: '1234', description: '4-digit PIN' })
  @IsString() @Length(4, 4) @Matches(/^\d{4}$/) pin!: string;
}

export class ResetPinDto {
  @ApiProperty({ description: 'Firebase ID token after phone OTP for PIN reset' })
  @IsString() idToken!: string;

  @ApiProperty({ example: '1234' })
  @IsString() @Length(4, 4) @Matches(/^\d{4}$/) newPin!: string;
}

export class SaveFcmTokenDto {
  @ApiProperty() @IsString() token!: string;
  @ApiPropertyOptional() @IsString() @IsOptional() userAgent?: string;
}
