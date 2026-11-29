import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class ReferralService {
  constructor(private prisma: PrismaService) {}

  async getMyReferrals(userId: string) {
    const referrals = await this.prisma.referral.findMany({
      where: { referrerId: userId },
      include: { referred: { select: { id: true, name: true, email: true, createdAt: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true, rewardPoints: true },
    });
    return { referrals, referralCode: user?.referralCode, totalPoints: user?.rewardPoints };
  }

  getMyRewards(userId: string) {
    return this.prisma.reward.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRewardSummary(userId: string) {
    const rewards = await this.prisma.reward.findMany({ where: { userId } });
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { rewardPoints: true } });
    const byType = rewards.reduce<Record<string, number>>((acc, r) => {
      acc[r.type] = (acc[r.type] ?? 0) + r.points;
      return acc;
    }, {});
    return { totalPoints: user?.rewardPoints ?? 0, byType, recentRewards: rewards.slice(0, 5) };
  }
}
