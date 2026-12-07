import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { RaffleService } from './raffle.service';
import { CreateRaffleDto, UpdateRaffleDto } from './raffle.dto';
import { AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';

@ApiTags('raffles')
@Controller('raffles')
export class RaffleController {
  constructor(private readonly raffleService: RaffleService) {}

  @Get() findAll() { return this.raffleService.findAll(); }

  @Get('admin/all')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission(['raffles', 'arena', 'discounts'])
  @ApiBearerAuth()
  findAllForAdmin() { return this.raffleService.findAllForAdmin(); }

  @Get(':id') findOne(@Param('id') id: string) { return this.raffleService.findPublicOne(id); }

  @Post()
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('raffles')
  @ApiBearerAuth()
  create(@Body() dto: CreateRaffleDto) { return this.raffleService.create(dto); }

  @Patch(':id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('raffles')
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() dto: UpdateRaffleDto) { return this.raffleService.update(id, dto); }

  @Delete(':id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('raffles')
  @ApiBearerAuth()
  remove(@Param('id') id: string) { return this.raffleService.remove(id); }
}
