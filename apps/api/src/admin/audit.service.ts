import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import type { AuditAction } from '@prisma/client';

export interface AuditContext {
  adminId: string;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  log(
    ctx: AuditContext,
    action: AuditAction,
    targetType: string,
    targetId: string,
    before?: object | null,
    after?: object | null,
  ) {
    return this.prisma.auditLog.create({
      data: {
        adminId: ctx.adminId,
        action,
        targetType,
        targetId,
        before: before ?? undefined,
        after: after ?? undefined,
        ipAddress: ctx.ipAddress,
      },
    });
  }

  findAll(limit = 100, offset = 0) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      include: { admin: { select: { id: true, name: true, email: true } } },
    });
  }

  findByTarget(targetType: string, targetId: string) {
    return this.prisma.auditLog.findMany({
      where: { targetType, targetId },
      orderBy: { createdAt: 'desc' },
      include: { admin: { select: { id: true, name: true, email: true } } },
    });
  }
}
