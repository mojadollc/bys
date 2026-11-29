import { Test } from '@nestjs/testing';
import { ReferralService } from './referral.service';
import { PrismaService } from '../common/prisma.service';

const mockPrisma = {
  referral: { findMany: jest.fn() },
  reward: { findMany: jest.fn() },
  user: { findUnique: jest.fn() },
};

describe('ReferralService', () => {
  let service: ReferralService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [ReferralService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get(ReferralService);
    jest.clearAllMocks();
  });

  it('getMyReferrals returns referrals and referral code', async () => {
    mockPrisma.referral.findMany.mockResolvedValue([{ id: 'r1', referred: { name: 'Bob' } }]);
    mockPrisma.user.findUnique.mockResolvedValue({ referralCode: 'ABC123', rewardPoints: 150 });
    const result = await service.getMyReferrals('u1');
    expect(result.referralCode).toBe('ABC123');
    expect(result.referrals).toHaveLength(1);
  });

  it('getRewardSummary aggregates points by type', async () => {
    mockPrisma.reward.findMany.mockResolvedValue([
      { type: 'REFERRAL_BONUS', points: 100 },
      { type: 'WELCOME_BONUS', points: 50 },
    ]);
    mockPrisma.user.findUnique.mockResolvedValue({ rewardPoints: 150 });
    const result = await service.getRewardSummary('u1');
    expect(result.totalPoints).toBe(150);
    expect(result.byType['REFERRAL_BONUS']).toBe(100);
    expect(result.byType['WELCOME_BONUS']).toBe(50);
  });
});
