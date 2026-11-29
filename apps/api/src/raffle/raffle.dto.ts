import { IsString, IsNumber, IsDateString, IsPositive, Min } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateRaffleDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsString() prizeDescription!: string;
  @ApiProperty() @IsNumber() @IsPositive() ticketPrice!: number;
  @ApiProperty() @IsNumber() @Min(1) maxTickets!: number;
  @ApiProperty() @IsDateString() drawDate!: string;
}

export class UpdateRaffleDto extends PartialType(CreateRaffleDto) {}
