import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { RaffleService } from './raffle.service';
import { PrismaService } from '../common/prisma.service';

const mockPrisma = {
  raffle: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('RaffleService', () => {
  let service: RaffleService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        RaffleService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(RaffleService);
    jest.clearAllMocks();
  });

  it('findAll returns array', async () => {
    mockPrisma.raffle.findMany.mockResolvedValue([]);
    expect(await service.findAll()).toEqual([]);
  });

  it('findOne throws when not found', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue(null);
    await expect(service.findOne('bad-id')).rejects.toThrow(NotFoundException);
  });

  it('create calls prisma.create', async () => {
    const dto = {
      title: 'Test',
      description: 'Desc',
      prizeDescription: 'Prize',
      ticketPrice: 10,
      maxTickets: 100,
      drawDate: new Date().toISOString(),
    };
    mockPrisma.raffle.create.mockResolvedValue({ id: '1', ...dto });
    const result = await service.create(dto);
    expect(mockPrisma.raffle.create).toHaveBeenCalledTimes(1);
    expect(result.id).toBe('1');
  });
});
