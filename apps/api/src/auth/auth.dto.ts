import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
