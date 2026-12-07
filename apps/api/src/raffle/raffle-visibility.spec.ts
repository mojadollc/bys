import 'reflect-metadata';
import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { ArenaService } from '../arena/arena.service';
import { ArenaController, ArenaAdminController } from '../arena/arena.controller';
import { AdminOrSubAdminGuard, PERMISSION_KEY } from '../auth/roles.guard';
import { RaffleController } from './raffle.controller';

describe('draft raffle visibility', () => {
  const prisma = {
    raffle: { findUnique: jest.fn() },
    drawEvent: { findUnique: jest.fn(), findMany: jest.fn() },
    drawSnapshot: { findUnique: jest.fn() },
  };
  const arena = new ArenaService(prisma as never, {} as never, {} as never);

  beforeEach(() => jest.resetAllMocks());

  it('limits public event listings but retains drafts in admin listings', async () => {
    prisma.drawEvent.findMany.mockResolvedValue([]);
    await arena.listEvents();
    expect(prisma.drawEvent.findMany.mock.calls[0][0].where).toEqual({ raffle: { status: { not: 'DRAFT' } } });
    await arena.listEvents(true);
    expect(prisma.drawEvent.findMany.mock.calls[1][0].where).toBeUndefined();
  });

  it('rejects draft event and snapshot access and permits published events', async () => {
    prisma.drawEvent.findUnique.mockResolvedValueOnce({ raffle: { status: 'DRAFT' } })
      .mockResolvedValueOnce({ raffle: { status: 'ACTIVE' } });
    await expect(arena.assertPublicEvent('draft')).rejects.toThrow(NotFoundException);
    await expect(arena.assertPublicEvent('active')).resolves.toBeUndefined();
    prisma.drawSnapshot.findUnique.mockResolvedValue({ drawEvent: { raffle: { status: 'DRAFT' } } });
    await expect(arena.assertPublicSnapshot('draft-snapshot')).rejects.toThrow(NotFoundException);
    prisma.raffle.findUnique.mockResolvedValue({ status: 'DRAFT' });
    await expect(arena.assertPublicRaffle('draft')).rejects.toThrow(NotFoundException);
  });

  it('requires an admin guard for unfiltered raffle and event reads', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, RaffleController.prototype.findAllForAdmin)).toContain(AdminOrSubAdminGuard);
    expect(Reflect.getMetadata(PERMISSION_KEY, RaffleController.prototype.findAllForAdmin)).toEqual(['raffles', 'arena', 'discounts']);
    expect(Reflect.getMetadata(GUARDS_METADATA, ArenaAdminController)).toContain(AdminOrSubAdminGuard);
    expect(Reflect.getMetadata(PERMISSION_KEY, ArenaAdminController)).toBe('arena');
  });

  it('rejects unauthenticated and unrelated users but permits authorized staff', async () => {
    const tokenCheck = jest.spyOn(Object.getPrototypeOf(AdminOrSubAdminGuard.prototype), 'canActivate');
    const permissions = { subAdminPermission: { findUnique: jest.fn() } };
    const guard = new AdminOrSubAdminGuard(new Reflector(), permissions as never);
    const request: { user?: { id: string; role: string } } = {};
    const ctx = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => RaffleController.prototype.findAllForAdmin,
      getClass: () => RaffleController,
    } as never;
    try {
      tokenCheck.mockRejectedValueOnce(new UnauthorizedException());
      await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
      tokenCheck.mockResolvedValue(true);
      request.user = { id: 'user', role: 'USER' };
      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
      request.user = { id: 'staff', role: 'SUB_ADMIN' };
      permissions.subAdminPermission.findUnique.mockResolvedValueOnce({ permissions: ['users'] });
      await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
      permissions.subAdminPermission.findUnique.mockResolvedValueOnce({ permissions: ['arena'] });
      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      request.user = { id: 'admin', role: 'ADMIN' };
      await expect(guard.canActivate(ctx)).resolves.toBe(true);
    } finally {
      tokenCheck.mockRestore();
    }
  });

  it('checks draft status before returning public event details', async () => {
    const service = {
      assertPublicEvent: jest.fn().mockRejectedValue(new NotFoundException()),
      getEvent: jest.fn(),
    };
    const controller = new ArenaController(service as never);
    await expect(controller.getEvent('draft')).rejects.toThrow(NotFoundException);
    expect(service.getEvent).not.toHaveBeenCalled();
    service.assertPublicEvent.mockResolvedValueOnce(undefined);
    service.getEvent.mockResolvedValueOnce({ id: 'active' });
    await expect(controller.getEvent('active')).resolves.toEqual({ id: 'active' });
  });
});
