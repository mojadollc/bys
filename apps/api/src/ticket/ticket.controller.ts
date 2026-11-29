import { Controller, Get, Post, Patch, Param, Body, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TicketService } from './ticket.service';
import { PurchaseTicketDto, UpdateTicketStatusDto } from './ticket.dto';

@ApiTags('tickets')
@Controller('tickets')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Get('raffle/:raffleId') findByRaffle(@Param('raffleId') raffleId: string) {
    return this.ticketService.findByRaffle(raffleId);
  }

  @Get('user/:userId') findByUser(@Param('userId') userId: string) {
    return this.ticketService.findByUser(userId);
  }

  @Post('purchase') purchase(@Body() dto: PurchaseTicketDto) {
    return this.ticketService.purchase(dto);
  }

  @Patch(':id/status') updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.ticketService.updateStatus(id, dto);
  }
}
