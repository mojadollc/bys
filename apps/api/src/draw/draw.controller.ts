import { Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DrawService } from './draw.service';
import { AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';

@ApiTags('draws')
@Controller('draws')
export class DrawController {
  constructor(private readonly drawService: DrawService) {}

  @Post(':raffleId')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('arena')
  @ApiBearerAuth()
  execute(@Param('raffleId') raffleId: string) {
    return this.drawService.executeDraw(raffleId);
  }

  @Get(':raffleId')
  findByRaffle(@Param('raffleId') raffleId: string) {
    return this.drawService.findByRaffle(raffleId);
  }
}
