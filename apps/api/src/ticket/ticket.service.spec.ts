import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { PrismaService } from '../common/prisma.service';
import { RedisService } from '../common/redis.service';

const mockPrisma = {
  raffle: { findUnique: jest.fn() },
  ticket: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  $transaction: jest.fn(),
};

const mockRedis = {
  client: { incr: jest.fn(), decr: jest.fn() },
};

describe('TicketService', () => {
  let service: TicketService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        TicketService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();
    service = module.get(TicketService);
    jest.clearAllMocks();
  });

  it('purchase throws when raffle not found', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue(null);
    await expect(service.purchase({ raffleId: 'r1', userId: 'u1' })).rejects.toThrow(NotFoundException);
  });

  it('purchase throws when raffle not active', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ status: 'DRAFT', soldTickets: 0, maxTickets: 100 });
    await expect(service.purchase({ raffleId: 'r1', userId: 'u1' })).rejects.toThrow(BadRequestException);
  });

  it('purchase throws when sold out', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ status: 'ACTIVE', soldTickets: 100, maxTickets: 100 });
    await expect(service.purchase({ raffleId: 'r1', userId: 'u1' })).rejects.toThrow(BadRequestException);
  });
});
