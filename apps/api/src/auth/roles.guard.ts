import {
  Injectable, CanActivate, ExecutionContext,
  ForbiddenException, SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../common/prisma.service';

export const ROLES_KEY = 'roles';
export const PERMISSION_KEY = 'permission';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
/** Mark a route with the permission key required for sub-admins */
export const RequirePermission = (perm: string | string[]) => SetMetadata(PERMISSION_KEY, perm);

/** Requires a valid JWT AND the user's role must be ADMIN. */
@Injectable()
export class AdminGuard extends AuthGuard('jwt') implements CanActivate {
  override async canActivate(ctx: ExecutionContext): Promise<boolean> {
    await super.canActivate(ctx);
    const user = ctx.switchToHttp().getRequest().user as { role: string } | undefined;
    if (user?.role !== 'ADMIN') throw new ForbiddenException('Admin access required');
    return true;
  }
}

/**
 * Allows ADMIN unconditionally.
 * Allows SUB_ADMIN only if their permissions array includes the required permission key.
 * Blocks everyone else.
 */
@Injectable()
export class AdminOrSubAdminGuard extends AuthGuard('jwt') implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) { super(); }

  override async canActivate(ctx: ExecutionContext): Promise<boolean> {
    await super.canActivate(ctx);
    const user = ctx.switchToHttp().getRequest().user as { id: string; role: string } | undefined;
    if (!user) throw new ForbiddenException('Not authenticated');
    if (user.role === 'ADMIN') return true;
    if (user.role !== 'SUB_ADMIN') throw new ForbiddenException('Admin access required');

    const required = this.reflector.getAllAndOverride<string | string[]>(PERMISSION_KEY, [
      ctx.getHandler(), ctx.getClass(),
    ]);
    // No @RequirePermission on this route — it's ADMIN-only, sub-admins are not allowed
    if (!required) throw new ForbiddenException('Admin access required');

    const record = await this.prisma.subAdminPermission.findUnique({ where: { userId: user.id } });
    // 'any' = route is accessible to any sub-admin with at least one permission
    if (required === 'any') {
      if (!record?.permissions.length) throw new ForbiddenException('No sub-admin permissions assigned');
      return true;
    }
    const allowed = Array.isArray(required) ? required : [required];
    if (!allowed.some((permission) => record?.permissions.includes(permission)))
      throw new ForbiddenException(`Missing permission: ${allowed.join(' or ')}`);
    return true;
  }
}

/** Requires a valid JWT AND the user's role must be in the @Roles() list. */
@Injectable()
export class RolesGuard extends AuthGuard('jwt') implements CanActivate {
  constructor(private reflector: Reflector) { super(); }

  override async canActivate(ctx: ExecutionContext): Promise<boolean> {
    await super.canActivate(ctx);
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(), ctx.getClass(),
    ]);
    if (!required?.length) return true;
    const user = ctx.switchToHttp().getRequest().user as { role: string } | undefined;
    if (!user || !required.includes(user.role))
      throw new ForbiddenException('Insufficient role');
    return true;
  }
}
