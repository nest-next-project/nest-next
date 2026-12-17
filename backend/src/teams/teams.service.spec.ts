import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Team } from './entities/team.entity.js';
import { TeamsService } from './teams.service.js';

describe('TeamsService', () => {
  let service: TeamsService;
  const mockTeamsRepo = {
    findOne: vi.fn(),
    create: vi.fn((d: Partial<Team>) => Object.assign({ id: 1 }, d)),
    save: vi.fn(async (t: Team) => t),
    remove: vi.fn(),
  };
  const mockUsersRepo = {
    findOne: vi.fn(),
    save: vi.fn(async (u: User) => u),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamsService,
        { provide: getRepositoryToken(Team), useValue: mockTeamsRepo },
        { provide: getRepositoryToken(User), useValue: mockUsersRepo },
      ],
    }).compile();
    service = module.get<TeamsService>(TeamsService);
  });

  it('rejects duplicate team names', async () => {
    mockTeamsRepo.findOne.mockResolvedValueOnce({ id: 1, name: 'Platform' });
    await expect(service.create({ name: 'Platform' })).rejects.toThrow(ConflictException);
  });

  it('assigns and removes a user from a team', async () => {
    mockTeamsRepo.findOne.mockResolvedValue({ id: 2, name: 'SRE', members: [], projects: [] });
    mockUsersRepo.findOne.mockResolvedValueOnce({ id: 9, teamId: null });

    await service.addMember(2, 9);
    expect(mockUsersRepo.save).toHaveBeenCalledWith(expect.objectContaining({ id: 9, teamId: 2 }));

    mockUsersRepo.findOne.mockResolvedValueOnce({ id: 9, teamId: 3 });
    await expect(service.removeMember(2, 9)).rejects.toThrow(BadRequestException);
  });
});
