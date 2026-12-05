import { IsString, IsNumber, IsDateString, IsPositive, Min, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class RaffleMechanicItemDto {
  @ApiProperty() @IsString() step!: string;
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
}

export class RafflePrizeDto {
  @ApiProperty({ enum: ['grand', '1st', '2nd', '3rd', 'consolation'] }) @IsString() tier!: string;
  @ApiProperty() @IsString() label!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
}

export class CreateRaffleDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() prizeDescription!: string;
  @ApiProperty() @Type(() => Number) @IsNumber() @IsPositive() ticketPrice!: number;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(1) maxTickets!: number;
  @ApiProperty() @IsDateString() drawDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() mechanics?: RaffleMechanicItemDto[];
  @ApiPropertyOptional() @IsOptional() @IsArray() prizes?: RafflePrizeDto[];
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() @Min(0) countdownThreshold?: number;
}

export class UpdateRaffleDto extends PartialType(CreateRaffleDto) {}
