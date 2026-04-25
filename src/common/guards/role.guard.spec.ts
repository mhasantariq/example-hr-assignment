import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLE_METADATA, RoleGuard } from './role.guard';

describe('RoleGuard', () => {
  const buildContext = (role?: string): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ headers: { 'x-user-role': role } }),
      }),
    }) as unknown as ExecutionContext;

  it('allows when no roles metadata is configured', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RoleGuard(reflector);
    expect(guard.canActivate(buildContext())).toBe(true);
  });

  it('allows when role header is accepted', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockImplementation((key: string) =>
          key === ROLE_METADATA ? ['manager'] : undefined,
        ),
    } as unknown as Reflector;
    const guard = new RoleGuard(reflector);
    expect(guard.canActivate(buildContext('manager'))).toBe(true);
  });

  it('throws when role header is missing or invalid', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['ops']),
    } as unknown as Reflector;
    const guard = new RoleGuard(reflector);
    expect(() => guard.canActivate(buildContext())).toThrow(ForbiddenException);
    expect(() => guard.canActivate(buildContext('employee'))).toThrow(
      ForbiddenException,
    );
  });
});
