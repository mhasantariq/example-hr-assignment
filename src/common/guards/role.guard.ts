import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export type UserRole = 'employee' | 'manager' | 'ops';
export const ROLE_METADATA = 'roles';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const acceptedRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLE_METADATA,
      [context.getHandler(), context.getClass()],
    );
    if (!acceptedRoles || acceptedRoles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();
    const role = request.headers['x-user-role'] as UserRole | undefined;
    if (!role || !acceptedRoles.includes(role)) {
      throw new ForbiddenException(
        'User role is not authorized for this action',
      );
    }
    return true;
  }
}
