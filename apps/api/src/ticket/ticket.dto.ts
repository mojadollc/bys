import { IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PurchaseTicketDto {
  @ApiProperty() @IsUUID() raffleId!: string;
  @ApiProperty() @IsUUID() userId!: string;
}

export class UpdateTicketStatusDto {
  @ApiProperty({ enum: ['RESERVED', 'PAID', 'CANCELLED'] })
  @IsString()
  status!: 'RESERVED' | 'PAID' | 'CANCELLED';
}
