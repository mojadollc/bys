import { IsInt, IsUUID, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReserveSlotDto {
  @ApiProperty() @IsUUID()  raffleId!: string;
  @ApiProperty() @IsInt() @Min(1) slotNumber!: number;
}

export class ReleaseSlotDto {
  @ApiProperty() @IsUUID()  raffleId!: string;
  @ApiProperty() @IsInt() @Min(1) slotNumber!: number;
}

export class ConfirmSlotDto {
  @ApiProperty() @IsUUID()  raffleId!: string;
  @ApiProperty() @IsInt() @Min(1) slotNumber!: number;
}
