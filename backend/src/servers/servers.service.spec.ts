import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Project } from '../projects/entities/project.entity.js';
import { Server } from './entities/server.entity.js';
import { ServersService } from './servers.service.js';

describe('ServersService', () => {
  let service: ServersService;
  const mockServersRepo = {
    findOne: vi.fn(),
    create: vi.fn((d: Partial<Server>) => Object.assign({ id: 1 }, d)),
    save: vi.fn(async (s: Server) => s),
    remove: vi.fn(),
  };
  const mockProjectsRepo = { findOne: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServersService,
        { provide: getRepositoryToken(Server), useValue: mockServersRepo },
        { provide: getRepositoryToken(Project), useValue: mockProjectsRepo },
      ],
    }).compile();
    service = module.get<ServersService>(ServersService);
  });

  it('throws NotFoundException if project does not exist', async () => {
    mockProjectsRepo.findOne.mockResolvedValueOnce(null);
    await expect(
      service.create({
        name: 'web-01',
        provider: 'AWS',
        region: 'eu-west-1',
        cpuCores: 4,
        ramGb: 16,
        storageGb: 200,
        ipAddress: '10.0.1.15',
        projectId: 99,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('zeros CPU and RAM usage when server status is set to STOPPED', async () => {
    mockServersRepo.findOne
      .mockResolvedValueOnce({
        id: 5,
        status: ServerStatus.RUNNING,
        cpuUsage: 62.5,
        ramUsage: 71.2,
        projectId: 1,
      })
      .mockResolvedValueOnce({
        id: 5,
        status: ServerStatus.STOPPED,
        cpuUsage: 0,
        ramUsage: 0,
        projectId: 1,
      });

    const updated = await service.update(5, { status: ServerStatus.STOPPED });
    expect(mockServersRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ServerStatus.STOPPED,
        cpuUsage: 0,
        ramUsage: 0,
      }),
    );
    expect(updated.status).toBe(ServerStatus.STOPPED);
  });
});
