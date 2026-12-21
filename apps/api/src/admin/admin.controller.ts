import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, UseGuards, Req, HttpCode,
  UseInterceptors, UploadedFiles, Logger,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsString, IsInt, IsPositive, IsOptional, IsIn, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Request } from 'express';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { AuthGuard } from '@nestjs/passport';
import { AdminGuard } from '../auth/roles.guard';
import { AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';
import { CurrentUser } from '../auth/jwt-auth.guard';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { VehicleService, CreateVehicleDto, UpdateVehicleDto } from './vehicle.service';
import { CampaignService, CreateCampaignDto, UpdateCampaignDto } from './campaign.service';
import { WinnerStoryService, CreateWinnerStoryDto, UpdateWinnerStoryDto } from './winner-story.service';
import { FraudService } from './fraud.service';
import { ReferralLinkService } from './referral-link.service';
import { R2Service } from '../common/r2.service';
import { FirebaseService } from '../common/firebase.service';
import type { AuditContext } from './audit.service';

class ChangeRoleDto {
  @ApiProperty({ enum: ['USER', 'ADMIN'] }) @IsIn(['USER', 'ADMIN']) role!: 'USER' | 'ADMIN';
}
class SetSubAdminDto {
  @ApiProperty() @IsString() userId!: string;
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) permissions!: string[];
}
class AdminRefundDto {
  @ApiProperty() @IsString() reason!: string;
}
class RewardAdjustDto {
  @ApiProperty() @IsInt() @IsPositive() points!: number;
  @ApiProperty() @IsString() description!: string;
}
class ResolveFlagDto {
  @ApiProperty() @IsString() note!: string;
  @ApiPropertyOptional() @IsOptional() dismiss?: boolean;
}


function auditCtx(user: { id: string }, req: Request): AuditContext {
  return {
    adminId: user.id,
    ipAddress: (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? req.socket.remoteAddress,
  };
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AdminOrSubAdminGuard)
@Controller('admin')
export class AdminController {
  private readonly logger = new Logger(AdminController.name);
  constructor(
    private admin: AdminService,
    private audit: AuditService,
    private vehicles: VehicleService,
    private campaigns: CampaignService,
    private fraud: FraudService,
    private referralLinks: ReferralLinkService,
    private r2: R2Service,
    private winnerStories: WinnerStoryService,
    private firebase: FirebaseService,
  ) {}

  // ── Sub-admin management (ADMIN only) ────────────────────────────────────────
  @Get('sub-admins') @UseGuards(AdminGuard)
  async listSubAdmins() {
    return this.admin.prisma.subAdminPermission.findMany({
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('sub-admins') @HttpCode(200) @UseGuards(AdminGuard)
  async setSubAdmin(@Body() dto: SetSubAdminDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.setSubAdmin(dto.userId, dto.permissions, auditCtx(u, req));
  }

  @Delete('sub-admins/:userId') @HttpCode(200) @UseGuards(AdminGuard)
  async removeSubAdmin(@Param('userId') userId: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.removeSubAdmin(userId, auditCtx(u, req));
  }

  // ── Env vars (ADMIN only) ─────────────────────────────────────────────────────
  @Get('env') @UseGuards(AdminGuard)
  getEnv() {
    const keys = [
      'R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_PUBLIC_URL',
      'PAYMENT_PROVIDER', 'MOCK_WEBHOOK_SECRET', 'HITPAY_API_KEY', 'HITPAY_WEBHOOK_SALT',
      'HITPAY_SANDBOX', 'HITPAY_REDIRECT_URL', 'HITPAY_WEBHOOK_URL',
      'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET',
      'HITPAY_FEE_PERCENT', 'HITPAY_FEE_FIXED_CENTS',
      'HITPAY_QRPH_FEE_PERCENT', 'HITPAY_QRPH_FEE_FIXED_CENTS',
      'HITPAY_OTC_FEE_PERCENT', 'HITPAY_OTC_FEE_FIXED_CENTS',
      'HITPAY_EWALLET_FEE_PERCENT', 'HITPAY_EWALLET_FEE_FIXED_CENTS',
      'STRIPE_FEE_PERCENT', 'STRIPE_FEE_FIXED_CENTS',
      'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY',
      'NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
      'NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
      'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'NEXT_PUBLIC_FIREBASE_APP_ID',
      'SLOT_TTL_SECONDS',
      // Email
      'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM',
      // Security
      'JWT_SECRET',
      // Push notifications
      'VAPID_SUBJECT', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY',
      // Runtime flags
      'NODE_ENV', 'ARENA_SANDBOX_SEED_ENABLED',
      // Frontend
      'NEXT_PUBLIC_API_URL',
    ];
    return Object.fromEntries(keys.map((k) => [k, process.env[k] ?? '']));
  }

  @Post('env') @HttpCode(200) @UseGuards(AdminGuard)
  async saveEnv(@Body() body: Record<string, string>) {
    try {
      // 1. Apply to process.env immediately so in-process services pick up values
      for (const [key, value] of Object.entries(body)) {
        if (value) process.env[key] = value;
      }

      // 2. Find the .env file — check mounted host path first, then cwd
      const candidates = [
        '/opt/bys/.env',
        join(process.cwd(), '../../.env'),
        join(process.cwd(), '.env'),
      ];
      const target = candidates.find((p) => existsSync(p)) ?? candidates[0]!;

      // 3. Read existing content (or start empty)
      const lines: string[] = existsSync(target)
        ? readFileSync(target, 'utf8').split('\n')
        : [];

      // 4. Upsert each key — always double-quote, escape backslashes + quotes + newlines
      // PAYMENT_PROVIDER is always written even if value is 'mock' (falsy check would skip it)
      const alwaysWrite = new Set(['PAYMENT_PROVIDER', 'SLOT_TTL_SECONDS', 'NODE_ENV', 'ARENA_SANDBOX_SEED_ENABLED']);
      for (const [key, value] of Object.entries(body)) {
        if (!value && !alwaysWrite.has(key)) continue;
        const safe = (value ?? '')
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"')
          .replace(/\r?\n/g, '\\n');
        const line = `${key}="${safe}"`;
        const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
        if (idx >= 0) lines[idx] = line;
        else lines.push(line);
      }

      // 5. Write back — filter blank lines that may have crept in
      const content = lines.filter((l) => l.trim() !== '').join('\n') + '\n';
      writeFileSync(target, content, 'utf8');
      this.logger.log(`Env vars saved to ${target} (${Object.keys(body).length} keys)`);

      // 6. Re-init Firebase in-process if its keys changed
      const firebaseKeys = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];
      if (firebaseKeys.some((k) => k in body && body[k])) {
        try { await this.firebase.tryInit(); } catch (e) {
          this.logger.warn(`Firebase re-init after save: ${e}`);
        }
      }

      return { message: 'Saved.', target };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`saveEnv failed: ${msg}`);
      // Return a readable error instead of a 500
      throw new (await import('@nestjs/common').then(m => m.BadRequestException))(`Could not write .env: ${msg}`);
    }
  }

  @Post('env/restart') @HttpCode(200) @UseGuards(AdminGuard)
  restartApi() {
    setTimeout(() => process.exit(0), 300);
    return { message: 'Restarting…' };
  }

  @Post('env/rebuild-web') @HttpCode(200) @UseGuards(AdminGuard)
  async rebuildWeb() {
    // Runs in background — client polls health to know when done
    const { execSync } = await import('child_process');
    setTimeout(() => {
      try {
        execSync(
          'docker compose -f /opt/bys/docker-compose.prod.yml build --no-cache web && docker compose -f /opt/bys/docker-compose.prod.yml up -d --no-deps web',
          { stdio: 'ignore', timeout: 300_000 },
        );
      } catch { /* logged by docker */ }
    }, 300);
    return { message: 'Web rebuild started…' };
  }

  // ── R2 Upload ─────────────────────────────────────────────────────────────────
  @Post('upload')
  @RequirePermission('any')
  @UseInterceptors(FilesInterceptor('files', 10, { limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Query('folder') folder = 'uploads',
  ) {
    const urls = await Promise.all(
      files.map((f) => this.r2.uploadBuffer(folder, f.buffer, f.mimetype)),
    );
    return { urls };
  }

  // ── Arena Demo Mode ──────────────────────────────────────────────────────────
  @Get('arena/demo-mode') @RequirePermission('arena')
  getDemoMode() {
    return { enabled: process.env['ARENA_DEMO_MODE'] === 'true' };
  }

  @Post('arena/demo-mode') @HttpCode(200) @RequirePermission('arena')
  setDemoMode(@Body() body: { enabled: boolean }) {
    process.env['ARENA_DEMO_MODE'] = body.enabled ? 'true' : 'false';
    return { enabled: body.enabled };
  }

  // ── Stats ─────────────────────────────────────────────────────────────────────
  @Get('stats') @RequirePermission('any') stats() { return this.admin.getStats(); }

  // ── Audit log ─────────────────────────────────────────────────────────────────
  @Get('audit') @RequirePermission('audit')
  @ApiQuery({ name: 'limit', required: false }) @ApiQuery({ name: 'offset', required: false })
  getAudit(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.audit.findAll(limit ? +limit : 100, offset ? +offset : 0);
  }

  // ── Users ─────────────────────────────────────────────────────────────────────
  @Get('users') @RequirePermission('users') @ApiQuery({ name: 'search', required: false })
  listUsers(@Query('search') search?: string) { return this.admin.listUsers(search); }

  @Get('users/:id') @RequirePermission('users')
  getUser(@Param('id') id: string) { return this.admin.getUser(id); }

  @Get('users/:id/ip-location') @RequirePermission('users')
  async getIpLocation(@Param('id') id: string) {
    const user = await this.admin.getUser(id);
    const ip = (user as { lastIp?: string | null }).lastIp;
    if (!ip) return { ip: null, location: null };
    try {
      const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,regionName,city,lat,lon,isp,query`);
      const data = await res.json() as { status: string; country?: string; regionName?: string; city?: string; lat?: number; lon?: number; isp?: string; query?: string };
      if (data.status !== 'success') return { ip, location: null };
      return { ip, location: { country: data.country, region: data.regionName, city: data.city, lat: data.lat, lon: data.lon, isp: data.isp } };
    } catch { return { ip, location: null }; }
  }

  @Patch('users/:id/role') @RequirePermission('users')
  changeRole(@Param('id') id: string, @Body() dto: ChangeRoleDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.changeUserRole(id, dto.role, auditCtx(u, req));
  }

  @Post('users/:id/ban') @HttpCode(200) @RequirePermission('users')
  banUser(@Param('id') id: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.banUser(id, auditCtx(u, req));
  }

  @Delete('users/:id') @HttpCode(200) @UseGuards(AdminGuard) @RequirePermission('users')
  deleteUser(@Param('id') id: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.deleteUser(id, auditCtx(u, req));
  }

  // ── Orders ────────────────────────────────────────────────────────────────────
  @Get('orders') @RequirePermission('orders') @ApiQuery({ name: 'status', required: false })
  listOrders(@Query('status') status?: string) { return this.admin.listOrders(status); }

  @Post('orders/:id/refund') @HttpCode(200) @RequirePermission('orders')
  adminRefund(@Param('id') id: string, @Body() dto: AdminRefundDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.adminRefund(id, dto.reason, auditCtx(u, req));
  }

  // ── Rewards ledger ────────────────────────────────────────────────────────────
  @Get('users/:id/rewards') @RequirePermission('users')
  getLedger(@Param('id') id: string) { return this.admin.getRewardsLedger(id); }

  @Post('users/:id/rewards/credit') @RequirePermission('users')
  credit(@Param('id') id: string, @Body() dto: RewardAdjustDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.creditReward(id, dto.points, dto.description, auditCtx(u, req));
  }

  @Post('users/:id/rewards/debit') @RequirePermission('users')
  debit(@Param('id') id: string, @Body() dto: RewardAdjustDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.admin.debitReward(id, dto.points, dto.description, auditCtx(u, req));
  }

  // ── Vehicles ──────────────────────────────────────────────────────────────────
  @Get('vehicles') @RequirePermission('vehicles') listVehicles() { return this.vehicles.findAll(false); }
  @Post('vehicles') @RequirePermission('vehicles') createVehicle(@Body() dto: CreateVehicleDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.vehicles.create(dto, auditCtx(u, req));
  }
  @Patch('vehicles/:id') @RequirePermission('vehicles') updateVehicle(@Param('id') id: string, @Body() dto: UpdateVehicleDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.vehicles.update(id, dto, auditCtx(u, req));
  }
  @Delete('vehicles/:id') @RequirePermission('vehicles') removeVehicle(@Param('id') id: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.vehicles.remove(id, auditCtx(u, req));
  }

  // ── Campaigns ─────────────────────────────────────────────────────────────────
  @Get('campaigns') @RequirePermission('campaigns') listCampaigns() { return this.campaigns.findAll(false); }
  @Post('campaigns') @RequirePermission('campaigns') createCampaign(@Body() dto: CreateCampaignDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.campaigns.create(dto, auditCtx(u, req));
  }
  @Patch('campaigns/:id') @RequirePermission('campaigns') updateCampaign(@Param('id') id: string, @Body() dto: UpdateCampaignDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.campaigns.update(id, dto, auditCtx(u, req));
  }
  @Delete('campaigns/:id') @RequirePermission('campaigns') removeCampaign(@Param('id') id: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.campaigns.remove(id, auditCtx(u, req));
  }

  // ── Fraud ─────────────────────────────────────────────────────────────────────
  @Get('fraud') @RequirePermission('fraud') @ApiQuery({ name: 'status', required: false })
  listFlags(@Query('status') status?: string) { return this.fraud.listFlags(status); }

  @Post('fraud/:id/resolve') @HttpCode(200) @RequirePermission('fraud')
  resolveFlag(@Param('id') id: string, @Body() dto: ResolveFlagDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.fraud.resolveFlag(id, dto.note, dto.dismiss ?? false, auditCtx(u, req));
  }

  // ── Referral links ────────────────────────────────────────────────────────────
  @Get('referral-links') @RequirePermission('users') listReferralLinks() { return this.referralLinks.listAll(); }

  // ── Winner Stories ────────────────────────────────────────────────────────────
  @Get('winner-stories/public')
  listWinnerStoriesPublic() { return this.winnerStories.findAll(true); }

  @Get('winner-stories') @RequirePermission('winner_stories') listWinnerStories() { return this.winnerStories.findAll(); }
  @Post('winner-stories') @RequirePermission('winner_stories') createWinnerStory(@Body() dto: CreateWinnerStoryDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.winnerStories.create(dto, auditCtx(u, req));
  }
  @Patch('winner-stories/:id') @RequirePermission('winner_stories') updateWinnerStory(@Param('id') id: string, @Body() dto: UpdateWinnerStoryDto, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.winnerStories.update(id, dto, auditCtx(u, req));
  }
  @Delete('winner-stories/:id') @RequirePermission('winner_stories') removeWinnerStory(@Param('id') id: string, @CurrentUser() u: { id: string }, @Req() req: Request) {
    return this.winnerStories.remove(id, auditCtx(u, req));
  }
}

/**
 * Separate controller with NO class-level AdminGuard.
 * GET /admin/sub-admins/me must be reachable by SUB_ADMIN users so the
 * layout can load their own permissions without hitting the ADMIN-only guard.
 */
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin/sub-admins')
export class SubAdminMeController {
  constructor(private admin: AdminService) {}

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  async getMySubAdminPerms(@CurrentUser() u: { id: string; role: string }) {
    if (u.role === 'ADMIN') return { permissions: null };
    const record = await this.admin.prisma.subAdminPermission.findUnique({
      where: { userId: u.id },
      select: { permissions: true },
    });
    return { permissions: record?.permissions ?? [] };
  }
}
