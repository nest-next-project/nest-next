import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Alert } from '../alerts/entities/alert.entity.js';
import { Application } from '../applications/entities/application.entity.js';
import { AlertSeverity } from '../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../common/enums/alert-status.enum.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { MonitoringService } from '../monitoring/monitoring.service.js';
import { Project } from '../projects/entities/project.entity.js';
import { Team } from '../teams/entities/team.entity.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  let service: DashboardService;

  const mockAlertsQb = {
    leftJoinAndSelect: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue([
      {
        id: 1,
        severity: AlertSeverity.CRITICAL,
        status: AlertStatus.ACTIVE,
        message: 'CPU > 90%',
      },
      {
        id: 2,
        severity: AlertSeverity.WARNING,
        status: AlertStatus.RESOLVED,
        message: 'RAM > 85%',
      },
    ]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: getRepositoryToken(Project),
          useValue: { count: vi.fn().mockResolvedValue(2), find: vi.fn().mockResolvedValue([]) },
        },
        {
          provide: getRepositoryToken(Team),
          useValue: { count: vi.fn().mockResolvedValue(3) },
        },
        {
          provide: getRepositoryToken(Application),
          useValue: { count: vi.fn().mockResolvedValue(5) },
        },
        {
          provide: getRepositoryToken(Alert),
          useValue: { createQueryBuilder: vi.fn(() => mockAlertsQb) },
        },
        {
          provide: MonitoringService,
          useValue: {
            getOverview: vi.fn().mockResolvedValue({
              servers: [
                {
                  id: 1,
                  name: 's1',
                  provider: 'AWS',
                  status: ServerStatus.RUNNING,
                  cpuUsage: 45,
                  ramUsage: 60,
                  availabilityPct: 100,
                },
                {
                  id: 2,
                  name: 's2',
                  provider: 'OVH',
                  status: ServerStatus.ERROR,
                  cpuUsage: 94,
                  ramUsage: 70,
                  availabilityPct: 98,
                },
              ],
              history: [{ timestamp: '2026-12-17T18:00:00Z', cpuUsage: 69.5, ramUsage: 65 }],
            }),
          },
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('aggregates live dashboard statistics and alert breakdowns', async () => {
    const overview = await service.getOverview();

    expect(overview.stats.totalProjects).toBe(2);
    expect(overview.stats.totalTeams).toBe(3);
    expect(overview.stats.totalServers).toBe(2);
    expect(overview.stats.runningServers).toBe(1);
    expect(overview.stats.totalApplications).toBe(5);
    expect(overview.stats.activeAlerts).toBe(1);
    expect(overview.stats.criticalAlerts).toBe(1);
    expect(overview.stats.availabilityPct).toBe(99);
    expect(overview.criticalIncidents).toHaveLength(1);
  });
});
