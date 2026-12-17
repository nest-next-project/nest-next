import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const createMockContext = (user?: { role: Role; isActive: boolean }): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when route is public', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValueOnce(true);
    expect(guard.canActivate(createMockContext())).toBe(true);
  });

  it('allows access when no roles metadata is defined', () => {
    vi.spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(undefined);
    expect(guard.canActivate(createMockContext({ role: Role.VIEWER, isActive: true }))).toBe(
      true,
    );
  });

  it('allows ADMIN when ADMIN role is required', () => {
    vi.spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce([Role.ADMIN]);
    expect(guard.canActivate(createMockContext({ role: Role.ADMIN, isActive: true }))).toBe(
      true,
    );
  });

  it('rejects VIEWER when ADMIN or DEVOPS role is required', () => {
    vi.spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce([Role.ADMIN, Role.DEVOPS]);
    expect(() =>
      guard.canActivate(createMockContext({ role: Role.VIEWER, isActive: true })),
    ).toThrow(ForbiddenException);
  });

  it('rejects deactivated users even with matching role', () => {
    vi.spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce([Role.ADMIN]);
    expect(() =>
      guard.canActivate(createMockContext({ role: Role.ADMIN, isActive: false })),
    ).toThrow(ForbiddenException);
  });
});
