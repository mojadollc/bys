import { Controller, Get, Post, Patch, Body, Param, UseGuards, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SupportService } from './support.service';
import { JwtAuthGuard, CurrentUser } from '../auth/jwt-auth.guard';
import { AdminOrSubAdminGuard, RequirePermission } from '../auth/roles.guard';

class SendMessageDto {
  @ApiProperty() @IsString() @MinLength(1) body!: string;
}

@ApiTags('support')
@Controller('support')
export class SupportController {
  constructor(private support: SupportService) {}

  // ── User endpoints ────────────────────────────────────────────────────────

  @Get('conversation')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getOrCreate(@CurrentUser() u: { id: string }) {
    return this.support.getOrCreateConversation(u.id);
  }

  @Post('conversation/message')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  send(@Body() dto: SendMessageDto, @CurrentUser() u: { id: string }) {
    return this.support.userSend(u.id, dto.body);
  }

  @Post('conversation/request-human')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  requestHuman(@CurrentUser() u: { id: string }) {
    return this.support.requestHuman(u.id);
  }

  @Post('conversation/close')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  close(@CurrentUser() u: { id: string }) {
    return this.support.closeConversation(u.id);
  }

  @Patch('conversation/read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(200)
  markRead(@CurrentUser() u: { id: string }) {
    return this.support.markUserRead(u.id);
  }

  // ── Agent / Admin endpoints ───────────────────────────────────────────────

  @Get('admin/conversations')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  listOpen() {
    return this.support.listOpen();
  }

  @Get('admin/conversations/unread')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  unreadCount() {
    return this.support.getUnreadCount();
  }

  @Get('admin/conversations/:id')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  getOne(@Param('id') id: string) {
    return this.support.getConversation(id);
  }

  @Post('admin/conversations/:id/claim')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  @HttpCode(200)
  claim(@Param('id') id: string, @CurrentUser() u: { id: string }) {
    return this.support.claimConversation(id, u.id);
  }

  @Post('admin/conversations/:id/message')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  agentSend(@Param('id') id: string, @Body() dto: SendMessageDto, @CurrentUser() u: { id: string }) {
    return this.support.agentSend(id, u.id, dto.body);
  }

  @Post('admin/conversations/:id/close')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  @HttpCode(200)
  agentClose(@Param('id') id: string, @CurrentUser() u: { id: string }) {
    return this.support.agentClose(id, u.id);
  }

  @Patch('admin/conversations/:id/read')
  @UseGuards(AdminOrSubAdminGuard)
  @RequirePermission('users')
  @ApiBearerAuth()
  @HttpCode(200)
  agentRead(@Param('id') id: string) {
    return this.support.markAgentRead(id);
  }
}
