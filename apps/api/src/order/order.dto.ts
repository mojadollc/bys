import { IsString, IsInt, IsPositive, IsOptional, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty() @IsString() raffleId!: string;
  @ApiProperty() @IsInt() @IsPositive() slotNumber!: number;
  @ApiProperty() @IsString() @Length(8, 64) idempotencyKey!: string;
}

export class RefundOrderDto {
  @ApiProperty() @IsString() orderId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reason?: string;
}
