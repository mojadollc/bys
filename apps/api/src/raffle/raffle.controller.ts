import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RaffleService } from './raffle.service';
import { CreateRaffleDto, UpdateRaffleDto } from './raffle.dto';

@ApiTags('raffles')
@Controller('raffles')
export class RaffleController {
  constructor(private readonly raffleService: RaffleService) {}

  @Get() findAll() { return this.raffleService.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.raffleService.findOne(id); }
  @Post() create(@Body() dto: CreateRaffleDto) { return this.raffleService.create(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateRaffleDto) { return this.raffleService.update(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.raffleService.remove(id); }
}
