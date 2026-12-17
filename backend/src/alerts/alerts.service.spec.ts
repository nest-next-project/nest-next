import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { AlertSeverity } from '../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../common/enums/alert-status.enum.js';
import { MetricType } from '../common/enums/metric-type.enum.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Server } from '../servers/entities/server.entity.js';
import { AlertsService } from './alerts.service.js';
import { AlertRule } from './entities/alert-rule.entity.js';
import { Alert } from './entities/alert.entity.js';

describe('AlertsService', () => {
  let service: AlertsService;
  const mockRulesRepo = { findOne: vi.fn(), create: vi.fn(), save: vi.fn(), remove: vi.fn() };
  const mockAlertsRepo = { findOne: vi.fn(), save: vi.fn() };
  const mockServersRepo = { findOne: vi.fn() };
  const mockDataSource = {
    transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: getRepositoryToken(AlertRule), useValue: mockRulesRepo },
        { provide: getRepositoryToken(Alert), useValue: mockAlertsRepo },
        { provide: getRepositoryToken(Server), useValue: mockServersRepo },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
  });

  it('creates a new alert on threshold breach and avoids duplicates for ongoing incidents', async () => {
    const savedAlerts: Partial<Alert>[] = [];
    const manager = {
      getRepository: vi.fn((entity) => {
        if (entity === AlertRule) {
          return {
            find: vi.fn().mockResolvedValue([
              {
                id: 1,
                metricType: MetricType.CPU,
                threshold: 90,
                severity: AlertSeverity.CRITICAL,
                isEnabled: true,
                serverId: 7,
              },
            ]),
          };
        }
        return {
          findOne: vi.fn(async () =>
            savedAlerts.length > 0 ? (savedAlerts[0] as Alert) : null,
          ),
          create: vi.fn((d: Partial<Alert>) => d),
          save: vi.fn(async (a: Partial<Alert>) => {
            savedAlerts.push(a);
            return a;
          }),
          find: vi.fn(async () =>
            savedAlerts.map((a, idx) => ({ id: idx + 1, severity: a.severity })),
          ),
        };
      }),
    } as unknown as EntityManager;

    const server = { id: 7, name: 'api-01', status: ServerStatus.RUNNING } as Server;

    const status1 = await service.evaluateRulesWithManager(manager, server, 94.5, 50);
    expect(status1).toBe(ServerStatus.ERROR);
    expect(savedAlerts).toHaveLength(1);

    // Second breach while ACTIVE incident exists must not create duplicate alert
    const status2 = await service.evaluateRulesWithManager(manager, server, 96.2, 55);
    expect(status2).toBe(ServerStatus.ERROR);
    expect(savedAlerts).toHaveLength(1);
  });

  it('rejects acknowledging an already resolved alert', async () => {
    mockAlertsRepo.findOne.mockResolvedValueOnce({
      id: 3,
      status: AlertStatus.RESOLVED,
    });

    await expect(service.acknowledgeAlert(3, 1)).rejects.toThrow(
      BadRequestException,
    );
  });
});
