import {
  Controller, Get, Post, Patch, Delete, Param, Body, Req, UseGuards, Query, BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { ArenaService } from './arena.service';
import { AdminGuard, AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';
import { AuthGuard } from '@nestjs/passport';

function auditCtx(req: Request) {
  const user = req.user as { id: string };
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? req.ip ?? '';
  return { adminId: user.id, ipAddress: ip };
}

// ── Public Arena endpoints ────────────────────────────────────────────────────

@ApiTags('arena')
@Controller('arena')
export class ArenaController {
  constructor(private arena: ArenaService) {}

  @Get('events')
  listEvents() { return this.arena.listEvents(); }

  @Get('events/raffle/:raffleId')
  async getEventByRaffle(@Param('raffleId') raffleId: string) {
    await this.arena.assertPublicEvent(raffleId, true);
    return this.arena.getEventByRaffle(raffleId);
  }

  @Get('events/:id')
  async getEvent(@Param('id') id: string) {
    await this.arena.assertPublicEvent(id);
    return this.arena.getEvent(id);
  }

  @Get('events/:id/live-draw')
  async getLiveDrawState(@Param('id') id: string) {
    await this.arena.assertPublicEvent(id);
    return this.arena.getLiveDrawState(id);
  }

  @Get('events/:id/activity-log')
  async getActivityLog(@Param('id') id: string) {
    await this.arena.assertPublicEvent(id);
    return this.arena.getActivityLog(id);
  }

  @Get('events/:id/history')
  async getDrawHistory(@Param('id') id: string) {
    await this.arena.assertPublicEvent(id);
    return this.arena.getDrawHistory(id);
  }

  @Get('results/:raffleId')
  async getPublicResult(@Param('raffleId') raffleId: string) {
    await this.arena.assertPublicRaffle(raffleId);
    return this.arena.getPublicResult(raffleId);
  }

  @Get('demo-mode')
  getDemoMode() {
    return { enabled: process.env['ARENA_DEMO_MODE'] === 'true' };
  }

  @Post('demo-mode')
  @UseGuards(AdminGuard)
  setDemoMode(@Body() body: { enabled: boolean }) {
    process.env['ARENA_DEMO_MODE'] = body.enabled ? 'true' : 'false';
    return { enabled: body.enabled };
  }

  @Get('snapshots/:snapshotId/verify')
  async verifySnapshot(
    @Param('snapshotId') snapshotId: string,
    @Query('hash') hash: string,
  ) {
    await this.arena.assertPublicSnapshot(snapshotId);
    return this.arena.verifySnapshot(snapshotId, hash);
  }

  @Get('snapshots/:snapshotId/tickets')
  async getSnapshotTickets(@Param('snapshotId') snapshotId: string) {
    await this.arena.assertPublicSnapshot(snapshotId);
    return this.arena.getSnapshotTickets(snapshotId);
  }
}

// ── Authenticated user endpoints ──────────────────────────────────────────────

@ApiTags('arena')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('arena')
export class ArenaUserController {
  constructor(private arena: ArenaService) {}

  @Post('claims')
  submitClaim(
    @Req() req: Request,
    @Body() body: {
      drawId: string;
      fullName: string;
      contactEmail: string;
      contactPhone: string;
      idDocRef: string;
      notes?: string;
    },
  ) {
    const user = req.user as { id: string };
    return this.arena.submitClaim(
      body.drawId, user.id, body.fullName,
      body.contactEmail, body.contactPhone, body.idDocRef, body.notes,
    );
  }

  @Get('claims/mine')
  getMyClaim(@Req() req: Request) {
    const user = req.user as { id: string };
    return this.arena.getMyClaim(user.id);
  }
}

// ── Admin Arena endpoints ─────────────────────────────────────────────────────

@ApiTags('arena-admin')
@ApiBearerAuth()
@UseGuards(AdminOrSubAdminGuard)
@RequirePermission('arena')
@Controller('admin/arena')
export class ArenaAdminController {
  constructor(private arena: ArenaService) {}

  @Post('events')
  createEvent(
    @Req() req: Request,
    @Body() body: { raffleId: string; title: string; description?: string; scheduledAt: string; youtubeVideoId?: string },
  ) {
    return this.arena.createEvent(
      body.raffleId, body.title, body.description ?? '',
      new Date(body.scheduledAt), body.youtubeVideoId, auditCtx(req),
    );
  }

  @Get('events')
  listEvents() { return this.arena.listEvents(true); }

  @Get('events/:id/activity-log')
  getActivityLog(@Param('id') id: string) { return this.arena.getActivityLog(id); }

  @Delete('events/:id')
  deleteEvent(@Req() req: Request, @Param('id') id: string) {
    return this.arena.deleteEvent(id, auditCtx(req));
  }

  @Patch('events/:id')
  updateEvent(@Req() req: Request, @Param('id') id: string, @Body() body: object) {
    return this.arena.updateEvent(id, body as never, auditCtx(req));
  }

  @Post('events/:id/snapshot')
  takeSnapshot(@Req() req: Request, @Param('id') id: string) {
    return this.arena.takeSnapshot(id, auditCtx(req));
  }

  @Post('events/:id/witnesses')
  addWitness(
    @Param('id') id: string,
    @Body() body: { witnessName: string; witnessRole: string; notes?: string },
  ) {
    return this.arena.addWitness(id, body.witnessName, body.witnessRole, body.notes);
  }

  @Patch('witnesses/:witnessId/approve')
  approveWitness(@Req() req: Request, @Param('witnessId') witnessId: string) {
    return this.arena.approveWitness(witnessId, auditCtx(req));
  }

  @Post('events/:id/mechanic')
  recordMechanic(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { legalAuthRef: string; mechanicDesc: string },
  ) {
    return this.arena.recordMechanic(id, body.legalAuthRef, body.mechanicDesc, auditCtx(req));
  }

  @Post('events/:id/execute')
  executeDraw(@Req() req: Request, @Param('id') id: string) {
    return this.arena.executeDraw(id, auditCtx(req));
  }

  @Post('events/:id/live-draw/start')
  startLiveDraw(@Req() req: Request, @Param('id') id: string) {
    return this.arena.startLiveDraw(id, auditCtx(req));
  }

  @Post('events/:id/live-draw/scramble')
  startScramble(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { durationSec: number },
  ) {
    return this.arena.startScramble(id, body.durationSec ?? 30, auditCtx(req));
  }

  @Post('sandbox/seed')
  seedSandbox(@Req() req: Request) {
    return this.arena.seedSandbox(auditCtx(req));
  }

  @Post('events/:id/live-draw/pick/:prizeIndex')
  pickPrize(
    @Req() req: Request,
    @Param('id') id: string,
    @Param('prizeIndex') prizeIndex: string,
    @Body() body: { idempotencyKey?: string },
  ) {
    const idempotencyKey = body?.idempotencyKey ?? `${id}-${prizeIndex}-${Date.now()}`;
    // Validate idempotency key format
    if (idempotencyKey.length > 128) {
      throw new BadRequestException('Idempotency key too long (max 128 chars)');
    }
    if (!/^[a-zA-Z0-9\-_:.]+$/.test(idempotencyKey)) {
      throw new BadRequestException('Idempotency key contains invalid characters');
    }
    return this.arena.pickPrize(id, parseInt(prizeIndex, 10), auditCtx(req), idempotencyKey);
  }

  @Post('events/:id/live-draw/reveal/:prizeIndex')
  revealPrize(@Req() req: Request, @Param('id') id: string, @Param('prizeIndex') prizeIndex: string) {
    return this.arena.revealPrize(id, parseInt(prizeIndex, 10), auditCtx(req));
  }

  @Get('events/:id/history')
  getDrawHistory(@Param('id') id: string) {
    return this.arena.getDrawHistory(id);
  }

  @Post('events/:id/live-draw/reset')
  resetDraw(@Req() req: Request, @Param('id') id: string) {
    return this.arena.resetDraw(id, auditCtx(req));
  }

  @Post('draws/:drawId/publish')
  publishResult(@Req() req: Request, @Param('drawId') drawId: string) {
    return this.arena.publishResult(drawId, auditCtx(req));
  }

  @Post('draws/:drawId/verify-winner')
  verifyWinner(@Req() req: Request, @Param('drawId') drawId: string) {
    return this.arena.verifyWinner(drawId, auditCtx(req));
  }

  @Get('claims')
  listClaims(@Query('status') status?: string) {
    return this.arena.listClaims(status);
  }

  @Patch('claims/:claimId/review')
  reviewClaim(
    @Req() req: Request,
    @Param('claimId') claimId: string,
    @Body() body: { status: 'APPROVED' | 'REJECTED'; reviewNote: string },
  ) {
    return this.arena.reviewClaim(claimId, body.status, body.reviewNote, auditCtx(req));
  }
}
