import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateUserDto, UpdateProfileDto, UpdateSecurityDto } from './user.dto';
import * as bcrypt from 'bcryptjs';

const SAFE_USER = {
  id: true, email: true, name: true, role: true,
  phone: true, avatarUrl: true, isEmailVerified: true,
  isTwoFactorEnabled: true, referralCode: true, rewardPoints: true,
  lastIp: true, lastCity: true, lastCountry: true,
  lastLatitude: true, lastLongitude: true, lastSeenAt: true,
  createdAt: true, updatedAt: true,
} as const;

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({ select: SAFE_USER });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: SAFE_USER });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.user.create({ data: { email: dto.email, name: dto.name, passwordHash }, select: SAFE_USER });
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    await this.findOne(id);
    return this.prisma.user.update({ where: { id }, data: dto, select: SAFE_USER });
  }

  async updateSecurity(id: string, dto: UpdateSecurityDto) {
    await this.findOne(id);
    return this.prisma.user.update({ where: { id }, data: dto, select: SAFE_USER });
  }

  async getDashboardSummary(userId: string) {
    const [user, ticketCount, activeTickets, notifications, rewards] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: SAFE_USER }),
      this.prisma.ticket.count({ where: { userId } }),
      this.prisma.ticket.count({ where: { userId, status: 'PAID' } }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { rewardPoints: true } }),
    ]);
    if (!user) throw new NotFoundException();
    return {
      user,
      stats: {
        totalTickets: ticketCount,
        activeTickets,
        unreadNotifications: notifications,
        rewardPoints: rewards?.rewardPoints ?? 0,
      },
    };
  }

  getMyTickets(userId: string) {
    return this.prisma.ticket.findMany({
      where: { userId },
      include: { raffle: { select: { id: true, title: true, status: true, drawDate: true, prizeDescription: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
