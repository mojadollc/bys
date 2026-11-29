import { Test } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UserService } from './user.service';
import { PrismaService } from '../common/prisma.service';

const fakeUser = { id: 'u1', email: 'a@b.com', name: 'A', role: 'USER', phone: null, avatarUrl: null, isEmailVerified: false, isTwoFactorEnabled: false, referralCode: 'ref1', rewardPoints: 50, createdAt: new Date(), updatedAt: new Date() };

const mockPrisma = {
  user: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  ticket: { count: jest.fn(), findMany: jest.fn() },
  notification: { count: jest.fn() },
};

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get(UserService);
    jest.clearAllMocks();
  });

  it('findOne throws NotFoundException when not found', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    await expect(service.findOne('bad')).rejects.toThrow(NotFoundException);
  });

  it('create throws ConflictException on duplicate email', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: '1' });
    await expect(service.create({ email: 'a@b.com', name: 'A', password: 'password1' })).rejects.toThrow(ConflictException);
  });

  it('updateProfile updates and returns safe user', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(fakeUser);
    mockPrisma.user.update.mockResolvedValue({ ...fakeUser, name: 'Updated' });
    const result = await service.updateProfile('u1', { name: 'Updated' });
    expect(result.name).toBe('Updated');
  });

  it('getDashboardSummary returns stats', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(fakeUser)
      .mockResolvedValueOnce({ rewardPoints: 50 });
    mockPrisma.ticket.count.mockResolvedValue(3);
    mockPrisma.notification.count.mockResolvedValue(2);
    const result = await service.getDashboardSummary('u1');
    expect(result.stats.totalTickets).toBe(3);
    expect(result.stats.unreadNotifications).toBe(2);
  });

  it('getMyTickets returns tickets with raffle info', async () => {
    mockPrisma.ticket.findMany.mockResolvedValue([{ id: 't1', raffle: { title: 'Test Raffle' } }]);
    const result = await service.getMyTickets('u1');
    expect(result[0].raffle.title).toBe('Test Raffle');
  });
});
