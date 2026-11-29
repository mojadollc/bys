import {
  Injectable, CanActivate, ExecutionContext,
  ForbiddenException, SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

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
