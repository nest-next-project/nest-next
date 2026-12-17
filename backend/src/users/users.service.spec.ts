import { ConflictException, BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../common/enums/role.enum.js';
import { Team } from '../teams/entities/team.entity.js';
import { User } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const mockUsersRepo = {
    findOne: vi.fn(),
    create: vi.fn((data: Partial<User>) => Object.assign({ id: 1 }, data)),
    save: vi.fn(async (user: User) => Object.assign(user, { id: user.id ?? 1 })),
    remove: vi.fn(),
    createQueryBuilder: vi.fn(),
  };
  const mockTeamsRepo = {
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockUsersRepo },
        { provide: getRepositoryToken(Team), useValue: mockTeamsRepo },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('hashes password with bcrypt on user creation', async () => {
    mockUsersRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 1,
        fullName: 'Alice Ops',
        email: 'alice@cloudops.io',
        role: Role.DEVOPS,
        isActive: true,
        teamId: null,
      });

    const created = await service.create({
      fullName: 'Alice Ops',
      email: 'ALICE@cloudops.io',
      password: 'Password123!',
      role: Role.DEVOPS,
    });

    const createArg = mockUsersRepo.create.mock.calls[0][0] as Partial<User>;
    expect(createArg.email).toBe('alice@cloudops.io');
    expect(createArg.passwordHash).toBeDefined();
    expect(createArg.passwordHash).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', createArg.passwordHash!)).toBe(true);
    expect(created.email).toBe('alice@cloudops.io');
  });

  it('throws ConflictException on duplicate email', async () => {
    mockUsersRepo.findOne.mockResolvedValueOnce({ id: 2, email: 'dup@cloudops.io' });

    await expect(
      service.create({
        fullName: 'Dup User',
        email: 'dup@cloudops.io',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents self-deletion', async () => {
    await expect(service.remove(5, 5)).rejects.toThrow(BadRequestException);
  });
});
