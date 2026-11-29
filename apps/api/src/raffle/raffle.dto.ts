import { IsString, IsNumber, IsDateString, IsPositive, Min, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateRaffleDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() prizeDescription!: string;
  @ApiProperty() @Type(() => Number) @IsNumber() @IsPositive() ticketPrice!: number;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(1) maxTickets!: number;
  @ApiProperty() @IsDateString() drawDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
}

export class UpdateRaffleDto extends PartialType(CreateRaffleDto) {}
