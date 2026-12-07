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

  it('excludes drafts from the public list', async () => {
    mockPrisma.raffle.findMany.mockResolvedValue([]);
    expect(await service.findAll()).toEqual([]);
    expect(mockPrisma.raffle.findMany).toHaveBeenCalledWith({
      where: { status: { not: 'DRAFT' } },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('includes drafts in the admin list', async () => {
    mockPrisma.raffle.findMany.mockResolvedValue([{ id: 'draft', status: 'DRAFT' }]);
    expect(await service.findAllForAdmin()).toEqual([{ id: 'draft', status: 'DRAFT' }]);
    expect(mockPrisma.raffle.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });
  });

  it('hides a draft at its public detail URL', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ id: 'draft', status: 'DRAFT' });
    await expect(service.findPublicOne('draft')).rejects.toThrow(NotFoundException);
    expect(await service.findOne('draft')).toEqual({ id: 'draft', status: 'DRAFT' });
  });

  it('preserves public access to non-draft raffles', async () => {
    mockPrisma.raffle.findUnique.mockResolvedValue({ id: 'active', status: 'ACTIVE' });
    expect(await service.findPublicOne('active')).toEqual({ id: 'active', status: 'ACTIVE' });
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
