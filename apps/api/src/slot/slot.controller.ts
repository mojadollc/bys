import { Controller, Get, Post, Delete, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsArray, IsInt, IsUUID, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SlotService } from './slot.service';
import { ReserveSlotDto, ReleaseSlotDto, ConfirmSlotDto } from './slot.dto';
import { JwtAuthGuard, OptionalJwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';

class ReserveManyDto {
  @ApiProperty() @IsUUID()  raffleId!: string;
  @ApiProperty({ type: [Number] }) @IsArray() @IsInt({ each: true }) @Min(1, { each: true }) slotNumbers!: number[];
}

@ApiTags('slots')
@Controller('slots')
export class SlotController {
  constructor(private readonly slotService: SlotService) {}

  /** Public grid — availability states visible to all; initials masked */
  @Get('grid/:raffleId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiQuery({ name: 'raffleId', type: String })
  getGrid(
    @Param('raffleId') raffleId: string,
    @CurrentUser() user: { id: string } | null,
  ) {
    return this.slotService.getGrid(raffleId, user?.id);
  }

  /** Reserve a slot — requires auth */
  @Post('reserve')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  reserve(@Body() dto: ReserveSlotDto, @CurrentUser() user: { id: string }) {
    return this.slotService.reserve(dto, user.id);
  }

  /** Reserve multiple slots at once — used after guest login to lock cart atomically */
  @Post('reserve-many')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  reserveMany(@Body() dto: ReserveManyDto, @CurrentUser() user: { id: string }) {
    return this.slotService.reserveMany(dto.raffleId, dto.slotNumbers, user.id);
  }

  /** Confirm (simulate checkout) — requires auth + ownership */
  @Post('confirm')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  confirm(@Body() dto: ConfirmSlotDto, @CurrentUser() user: { id: string }) {
    return this.slotService.confirm(dto, user.id);
  }

  /** Release a reservation — requires auth + ownership */
  @Delete('release')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  release(@Body() dto: ReleaseSlotDto, @CurrentUser() user: { id: string }) {
    return this.slotService.release(dto, user.id);
  }

  /** Get caller's active reservations for a raffle */
  @Get('my/:raffleId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getMyReservations(
    @Param('raffleId') raffleId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.slotService.getMyReservations(raffleId, user.id);
  }
}
