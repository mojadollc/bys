import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { EventService, EventDto } from './event.service';
import { AdminGuard, AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';

function auditCtx(req: Request) {
  const user = req.user as { id: string };
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? req.ip ?? '';
  return { adminId: user.id, ipAddress: ip };
}

// ── Public ────────────────────────────────────────────────────────────────────
@ApiTags('events')
@Controller('events')
export class EventController {
  constructor(private events: EventService) {}

  @Get()
  list() { return this.events.listPublished(); }
}

// ── Admin ─────────────────────────────────────────────────────────────────────
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AdminOrSubAdminGuard)
@RequirePermission('events')
@Controller('admin/events')
export class AdminEventController {
  constructor(private events: EventService) {}

  @Get()
  listAll() { return this.events.listAll(); }

  @Post()
  create(@Body() dto: EventDto, @Req() req: Request) {
    return this.events.create(dto, auditCtx(req));
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<EventDto>, @Req() req: Request) {
    return this.events.update(id, dto, auditCtx(req));
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.events.remove(id, auditCtx(req));
  }
}
