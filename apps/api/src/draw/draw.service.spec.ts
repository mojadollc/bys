import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DrawService } from './draw.service';
import { PrismaService } from '../common/prisma.service';

const mockPrisma = {
  raffle: { findUnique: jest.fn(), update: jest.fn() },
  ticket: { findMany: jest.fn() },
  draw: { create: jest.fn(), findUnique: jest.fn() },
  $transaction: jest.fn(),
};

describe('DrawService', () => {
  let service: DrawService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        DrawService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(DrawService);
    jest.clearAllMocks();
  });

  it('throws when raffle not found', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue(null);
    await expect(service.executeDraw('r1')).rejects.toThrow(NotFoundException);
  });

  it('throws when raffle not active', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ status: 'COMPLETED' });
    await expect(service.executeDraw('r1')).rejects.toThrow(BadRequestException);
  });

  it('throws when no paid tickets', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ status: 'ACTIVE' });
    mockPrisma.ticket.findMany.mockResolvedValue([]);
    await expect(service.executeDraw('r1')).rejects.toThrow(BadRequestException);
  });

  it('executes draw and returns result', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ id: 'r1', status: 'ACTIVE' });
    mockPrisma.ticket.findMany.mockResolvedValue([{ id: 't1', userId: 'u1' }]);
    const drawResult = { id: 'd1', raffleId: 'r1', winningTicketId: 't1', winnerId: 'u1' };
    mockPrisma.$transaction.mockImplementation(async (fn: any) => fn(mockPrisma));
    mockPrisma.draw.create.mockResolvedValue(drawResult);
    mockPrisma.raffle.update.mockResolvedValue({});
    const result = await service.executeDraw('r1');
    expect(result).toEqual(drawResult);
  });
});
