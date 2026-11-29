import { Controller, Post, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DrawService } from './draw.service';

@ApiTags('draws')
@Controller('draws')
export class DrawController {
  constructor(private readonly drawService: DrawService) {}

  @Post(':raffleId') execute(@Param('raffleId') raffleId: string) {
    return this.drawService.executeDraw(raffleId);
  }

  @Get(':raffleId') findByRaffle(@Param('raffleId') raffleId: string) {
    return this.drawService.findByRaffle(raffleId);
  }
}
