import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiQuery } from '@nestjs/swagger';
import { VehicleService } from '../admin/vehicle.service';
import { CampaignService } from '../admin/campaign.service';
import { WinnerStoryService } from '../admin/winner-story.service';

@ApiTags('vehicles')
@Controller('vehicles')
export class VehicleController {
  constructor(private vehicles: VehicleService) {}

  @Get() @ApiQuery({ name: 'all', required: false })
  findAll(@Query('all') all?: string) { return this.vehicles.findAll(all !== 'true'); }

  @Get(':id') findOne(@Param('id') id: string) { return this.vehicles.findOne(id); }
}

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignController {
  constructor(private campaigns: CampaignService) {}

  @Get() @ApiQuery({ name: 'all', required: false })
  findAll(@Query('all') all?: string) { return this.campaigns.findAll(all !== 'true'); }

  @Get(':id') findOne(@Param('id') id: string) { return this.campaigns.findOne(id); }
}

@ApiTags('winner-stories')
@Controller('winner-stories')
export class WinnerStoryController {
  constructor(private winnerStories: WinnerStoryService) {}

  @Get() findAll() { return this.winnerStories.findAll(true); }
}
