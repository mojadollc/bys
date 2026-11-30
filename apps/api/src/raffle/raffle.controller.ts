import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { RaffleService } from './raffle.service';
import { CreateRaffleDto, UpdateRaffleDto } from './raffle.dto';
import { AdminGuard } from '../auth/roles.guard';

@ApiTags('raffles')
@Controller('raffles')
export class RaffleController {
  constructor(private readonly raffleService: RaffleService) {}

  @Get() findAll() { return this.raffleService.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.raffleService.findOne(id); }

  @Post()
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  create(@Body() dto: CreateRaffleDto) { return this.raffleService.create(dto); }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdateRaffleDto) { return this.raffleService.update(id, dto); }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) { return this.raffleService.remove(id); }
}
