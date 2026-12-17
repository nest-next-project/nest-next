import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApplicationStatus } from '../common/enums/application-status.enum.js';
import { Environment } from '../environments/entities/environment.entity.js';
import { Server } from '../servers/entities/server.entity.js';
import { ApplicationsService } from './applications.service.js';
import { Application } from './entities/application.entity.js';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  const mockAppsRepo = {
    findOne: vi.fn(),
    create: vi.fn((d: Partial<Application>) => Object.assign({ id: 1 }, d)),
    save: vi.fn(async (a: Application) => Object.assign(a, { id: 1 })),
    remove: vi.fn(),
  };
  const mockServersRepo = { findOne: vi.fn() };
  const mockEnvsRepo = { findOne: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        { provide: getRepositoryToken(Application), useValue: mockAppsRepo },
        { provide: getRepositoryToken(Server), useValue: mockServersRepo },
        { provide: getRepositoryToken(Environment), useValue: mockEnvsRepo },
      ],
    }).compile();
    service = module.get<ApplicationsService>(ApplicationsService);
  });

  it('rejects linking a server and environment from different projects', async () => {
    mockServersRepo.findOne.mockResolvedValueOnce({ id: 1, projectId: 10 });
    mockEnvsRepo.findOne.mockResolvedValueOnce({ id: 2, projectId: 20 });

    await expect(
      service.create({
        name: 'billing-api',
        version: '1.2.0',
        status: ApplicationStatus.RUNNING,
        serverId: 1,
        environmentId: 2,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates application when server and environment belong to the same project', async () => {
    mockServersRepo.findOne.mockResolvedValueOnce({ id: 1, projectId: 10 });
    mockEnvsRepo.findOne.mockResolvedValueOnce({ id: 2, projectId: 10 });
    mockAppsRepo.findOne.mockResolvedValueOnce({
      id: 1,
      name: 'billing-api',
      version: '1.2.0',
      status: ApplicationStatus.RUNNING,
      serverId: 1,
      environmentId: 2,
    });

    const created = await service.create({
      name: 'billing-api',
      version: '1.2.0',
      serverId: 1,
      environmentId: 2,
    });

    expect(created.name).toBe('billing-api');
    expect(mockAppsRepo.save).toHaveBeenCalledTimes(1);
  });
});
