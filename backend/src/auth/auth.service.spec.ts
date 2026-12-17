import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { Role } from '../common/enums/role.enum.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const mockUsersService = {
    findByEmailWithPassword: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    updateOwnProfile: vi.fn(),
  };
  const mockJwtService = {
    signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('returns JWT and user on valid login', async () => {
    const hash = await bcrypt.hash('Secret123!', 10);
    mockUsersService.findByEmailWithPassword.mockResolvedValueOnce({
      id: 10,
      email: 'admin@cloudops.io',
      passwordHash: hash,
      isActive: true,
      role: Role.ADMIN,
    });
    mockUsersService.findOne.mockResolvedValueOnce({
      id: 10,
      fullName: 'Admin',
      email: 'admin@cloudops.io',
      role: Role.ADMIN,
      isActive: true,
    });

    const result = await service.login({
      email: 'admin@cloudops.io',
      password: 'Secret123!',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.role).toBe(Role.ADMIN);
    expect(mockJwtService.signAsync).toHaveBeenCalledWith({
      sub: 10,
      email: 'admin@cloudops.io',
      role: Role.ADMIN,
    });
  });

  it('throws UnauthorizedException on wrong password', async () => {
    const hash = await bcrypt.hash('Secret123!', 10);
    mockUsersService.findByEmailWithPassword.mockResolvedValueOnce({
      id: 10,
      email: 'admin@cloudops.io',
      passwordHash: hash,
      isActive: true,
      role: Role.ADMIN,
    });

    await expect(
      service.login({ email: 'admin@cloudops.io', password: 'WrongPassword!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('registers new users strictly as VIEWER', async () => {
    mockUsersService.create.mockResolvedValueOnce({
      id: 11,
      fullName: 'New Viewer',
      email: 'viewer@cloudops.io',
      role: Role.VIEWER,
      isActive: true,
    });

    const result = await service.register({
      fullName: 'New Viewer',
      email: 'viewer@cloudops.io',
      password: 'Password123!',
    });

    expect(mockUsersService.create).toHaveBeenCalledWith({
      fullName: 'New Viewer',
      email: 'viewer@cloudops.io',
      password: 'Password123!',
      role: Role.VIEWER,
    });
    expect(result.accessToken).toBe('signed-jwt-token');
  });
});
