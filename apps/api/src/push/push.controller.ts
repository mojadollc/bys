import { Controller, Get, Post, Delete, Body, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { PushService } from './push.service';

@ApiTags('push')
@Controller('push')
export class PushController {
  constructor(private push: PushService) {}

  @Get('vapid-public-key')
  getVapidKey() {
    return this.push.getVapidPublicKey();
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('subscribe')
  subscribe(
    @Req() req: Request,
    @Body() body: { endpoint: string; p256dh: string; auth: string },
  ) {
    const user = req.user as { userId: string };
    const ua = req.headers['user-agent'];
    return this.push.subscribe(user.userId, body.endpoint, body.p256dh, body.auth, ua);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Delete('unsubscribe')
  unsubscribe(@Req() req: Request, @Body() body: { endpoint: string }) {
    const user = req.user as { userId: string };
    return this.push.unsubscribe(user.userId, body.endpoint);
  }
}
