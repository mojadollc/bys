import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { TicketService } from './ticket.service';
import { UpdateTicketStatusDto } from './ticket.dto';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/roles.guard';
import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class PurchaseTicketBodyDto {
  @ApiProperty() @IsUUID() raffleId!: string;
}

@ApiTags('tickets')
@Controller('tickets')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Get('raffle/:raffleId')
  findByRaffle(@Param('raffleId') raffleId: string) {
    return this.ticketService.findByRaffle(raffleId);
  }

  @Get('user/:userId')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  findByUser(@Param('userId') userId: string) {
    return this.ticketService.findByUser(userId);
  }

  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  purchase(@Body() dto: PurchaseTicketBodyDto, @CurrentUser() user: { id: string }) {
    return this.ticketService.purchase({ raffleId: dto.raffleId, userId: user.id });
  }

  @Patch(':id/status')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.ticketService.updateStatus(id, dto);
  }
}
