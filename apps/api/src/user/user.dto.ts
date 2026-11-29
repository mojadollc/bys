import { IsEmail, IsString, MinLength, IsOptional, IsBoolean, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty() @IsEmail()              email!: string;
  @ApiProperty() @IsString()             name!: string;
  @ApiProperty() @IsString() @MinLength(8) password!: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional() @IsString()  @IsOptional() name?: string;
  @ApiPropertyOptional() @IsString()  @IsOptional() phone?: string;
  @ApiPropertyOptional() @IsUrl()     @IsOptional() avatarUrl?: string;
}

export class UpdateSecurityDto {
  @ApiPropertyOptional() @IsBoolean() @IsOptional() isTwoFactorEnabled?: boolean;
}
