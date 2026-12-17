import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AlertsService } from '../alerts/alerts.service.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Server } from '../servers/entities/server.entity.js';
import { Metric } from './entities/metric.entity.js';
import { MonitoringService } from './monitoring.service.js';

describe('MonitoringService', () => {
  let service: MonitoringService;
  const mockMetricsRepo = {
    createQueryBuilder: vi.fn(),
  };
  const mockServersRepo = {
    find: vi.fn(),
    findOne: vi.fn(),
  };
  const mockAlertsService = {
    evaluateRulesWithManager: vi.fn().mockResolvedValue(ServerStatus.RUNNING),
  };

  const savedMetrics: Partial<Metric>[] = [];
  const savedServers: Partial<Server>[] = [];

  const mockDataSource = {
    transaction: vi.fn(async (cb: (manager: unknown) => Promise<void>) => {
      const manager = {
        getRepository: (entity: unknown) => {
          if (entity === Metric) {
            return {
              create: (d: Partial<Metric>) => d,
              save: async (m: Partial<Metric>) => {
                savedMetrics.push(m);
                return m;
              },
            };
          }
          return {
            findOne: async ({ where }: { where: { id: number } }) =>
              mockServersRepo.findOne({ where }),
            save: async (s: Partial<Server>) => {
              savedServers.push(s);
              return s;
            },
          };
        },
      };
      await cb(manager);
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    savedMetrics.length = 0;
    savedServers.length = 0;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MonitoringService,
        { provide: getRepositoryToken(Metric), useValue: mockMetricsRepo },
        { provide: getRepositoryToken(Server), useValue: mockServersRepo },
        { provide: AlertsService, useValue: mockAlertsService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<MonitoringService>(MonitoringService);
  });

  it('collects metrics for RUNNING servers and marks STOPPED servers unavailable at 0%', async () => {
    const runningServer = {
      id: 1,
      name: 'prod-1',
      status: ServerStatus.RUNNING,
      cpuUsage: 40,
      ramUsage: 50,
    } as Server;
    const stoppedServer = {
      id: 2,
      name: 'dr-1',
      status: ServerStatus.STOPPED,
      cpuUsage: 0,
      ramUsage: 0,
    } as Server;

    mockServersRepo.find.mockResolvedValueOnce([runningServer, stoppedServer]);
    mockServersRepo.findOne
      .mockResolvedValueOnce(Object.assign({}, runningServer))
      .mockResolvedValueOnce(Object.assign({}, stoppedServer));

    const result = await service.runMonitoringCycle();

    expect(result.processedServers).toBe(2);
    expect(savedMetrics).toHaveLength(2);
    expect(savedMetrics[0].isAvailable).toBe(true);
    expect(savedMetrics[0].cpuUsage).toBeGreaterThanOrEqual(5);
    expect(savedMetrics[1].isAvailable).toBe(false);
    expect(savedMetrics[1].cpuUsage).toBe(0);
    expect(savedMetrics[1].ramUsage).toBe(0);
    expect(mockAlertsService.evaluateRulesWithManager).toHaveBeenCalledTimes(1);
  });
});
