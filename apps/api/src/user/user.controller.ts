import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto, UpdateProfileDto, UpdateSecurityDto } from './user.dto';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';
import { AdminGuard, AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  findAll() { return this.userService.findAll(); }

  @Get(':id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  findOne(@Param('id') id: string) { return this.userService.findOne(id); }

  @Post()
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  create(@Body() dto: CreateUserDto) { return this.userService.create(dto); }

  // ── Authenticated user endpoints ──────────────────────────────────────────

  @Get('me/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getProfile(@CurrentUser() user: { id: string }) {
    return this.userService.findOne(user.id);
  }

  @Patch('me/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateProfile(@CurrentUser() user: { id: string }, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(user.id, dto);
  }

  @Patch('me/security')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateSecurity(@CurrentUser() user: { id: string }, @Body() dto: UpdateSecurityDto) {
    return this.userService.updateSecurity(user.id, dto);
  }

  @Get('me/dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getDashboard(@CurrentUser() user: { id: string }) {
    return this.userService.getDashboardSummary(user.id);
  }

  @Get('me/tickets')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getMyTickets(@CurrentUser() user: { id: string }) {
    return this.userService.getMyTickets(user.id);
  }
}
