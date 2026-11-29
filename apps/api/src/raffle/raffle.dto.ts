import { IsString, IsNumber, IsDateString, IsPositive, Min, IsOptional, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class RaffleMechanicItemDto {
  @ApiProperty() @IsString() step!: string;
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
}

export class CreateRaffleDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() prizeDescription!: string;
  @ApiProperty() @Type(() => Number) @IsNumber() @IsPositive() ticketPrice!: number;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(1) maxTickets!: number;
  @ApiProperty() @IsDateString() drawDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() mechanics?: RaffleMechanicItemDto[];
}

export class UpdateRaffleDto extends PartialType(CreateRaffleDto) {}
