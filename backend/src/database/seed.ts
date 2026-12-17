import * as bcrypt from 'bcrypt';
import { AlertSeverity } from '../common/enums/alert-severity.enum.js';
import { ApplicationStatus } from '../common/enums/application-status.enum.js';
import { EnvironmentType } from '../common/enums/environment-type.enum.js';
import { MetricType } from '../common/enums/metric-type.enum.js';
import { Role } from '../common/enums/role.enum.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Team } from '../teams/entities/team.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Project } from '../projects/entities/project.entity.js';
import { Environment } from '../environments/entities/environment.entity.js';
import { Server } from '../servers/entities/server.entity.js';
import { Application } from '../applications/entities/application.entity.js';
import { AlertRule } from '../alerts/entities/alert-rule.entity.js';
import { Metric } from '../monitoring/entities/metric.entity.js';
import { AppDataSource } from './data-source.js';

async function seed(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();

  const teamRepo = AppDataSource.getRepository(Team);
  const userRepo = AppDataSource.getRepository(User);
  const projectRepo = AppDataSource.getRepository(Project);
  const envRepo = AppDataSource.getRepository(Environment);
  const serverRepo = AppDataSource.getRepository(Server);
  const appRepo = AppDataSource.getRepository(Application);
  const ruleRepo = AppDataSource.getRepository(AlertRule);
  const metricRepo = AppDataSource.getRepository(Metric);

  const existingAdmin = await userRepo.findOneBy({ email: 'admin@cloudops.io' });
  const existingProjects = await projectRepo.count();
  if (existingAdmin && existingProjects > 0) {
    console.log('Seed skipped: seeded accounts and projects already exist.');
    await AppDataSource.destroy();
    return;
  }

  const platformTeam =
    (await teamRepo.findOneBy({ name: 'Platform Engineering' })) ??
    (await teamRepo.save(
      teamRepo.create({
        name: 'Platform Engineering',
        description:
          'Core Kubernetes, networking, and multi-cloud infrastructure team.',
      }),
    ));
  const sreTeam =
    (await teamRepo.findOneBy({ name: 'Site Reliability' })) ??
    (await teamRepo.save(
      teamRepo.create({
        name: 'Site Reliability',
        description:
          'Observability, incident response, and production availability.',
      }),
    ));

  const defaultPass = await bcrypt.hash('CloudOps123!', 10);
  const seededUsers = [
    {
      fullName: 'Sarah Connor',
      email: 'admin@cloudops.io',
      passwordHash: defaultPass,
      role: Role.ADMIN,
      isActive: true,
      teamId: platformTeam.id,
    },
    {
      fullName: 'Alex Mercer',
      email: 'devops@cloudops.io',
      passwordHash: defaultPass,
      role: Role.DEVOPS,
      isActive: true,
      teamId: sreTeam.id,
    },
    {
      fullName: 'Elena Vance',
      email: 'viewer@cloudops.io',
      passwordHash: defaultPass,
      role: Role.VIEWER,
      isActive: true,
      teamId: platformTeam.id,
    },
  ];

  for (const userData of seededUsers) {
    const exists = await userRepo.findOneBy({ email: userData.email });
    if (!exists) {
      await userRepo.save(userRepo.create(userData));
    }
  }

  if (existingProjects > 0) {
    console.log('Seeded missing default users.');
    await AppDataSource.destroy();
    return;
  }

  const billingProject = await projectRepo.save(
    projectRepo.create({
      name: 'FinPay Core Platform',
      description: 'High-throughput payment gateway and ledger microservices.',
      teamId: platformTeam.id,
    }),
  );

  const telemetryProject = await projectRepo.save(
    projectRepo.create({
      name: 'Edge Telemetry Mesh',
      description: 'Global IoT ingestion pipelines and analytics workers.',
      teamId: sreTeam.id,
    }),
  );

  const [prodEnv, stagingEnv, devEnv] = await envRepo.save([
    envRepo.create({
      name: 'prod-eu',
      type: EnvironmentType.PRODUCTION,
      projectId: billingProject.id,
    }),
    envRepo.create({
      name: 'staging-eu',
      type: EnvironmentType.STAGING,
      projectId: billingProject.id,
    }),
    envRepo.create({
      name: 'dev-edge',
      type: EnvironmentType.DEVELOPMENT,
      projectId: telemetryProject.id,
    }),
  ]);

  const [apiServer, dbServer, workerServer, standbyServer] = await serverRepo.save([
    serverRepo.create({
      name: 'finpay-api-prod-01',
      provider: 'AWS',
      region: 'eu-west-1',
      cpuCores: 16,
      ramGb: 64,
      storageGb: 500,
      ipAddress: '10.24.10.11',
      status: ServerStatus.RUNNING,
      cpuUsage: 42.5,
      ramUsage: 58.2,
      lastMetricAt: new Date(),
      projectId: billingProject.id,
    }),
    serverRepo.create({
      name: 'finpay-mysql-prod-01',
      provider: 'OVH',
      region: 'rbx-1',
      cpuCores: 32,
      ramGb: 128,
      storageGb: 2000,
      ipAddress: '10.24.10.22',
      status: ServerStatus.RUNNING,
      cpuUsage: 51.0,
      ramUsage: 67.4,
      lastMetricAt: new Date(),
      projectId: billingProject.id,
    }),
    serverRepo.create({
      name: 'edge-ingest-01',
      provider: 'Azure',
      region: 'westeurope',
      cpuCores: 8,
      ramGb: 32,
      storageGb: 400,
      ipAddress: '10.30.4.18',
      status: ServerStatus.RUNNING,
      cpuUsage: 36.8,
      ramUsage: 49.1,
      lastMetricAt: new Date(),
      projectId: telemetryProject.id,
    }),
    serverRepo.create({
      name: 'edge-dr-standby',
      provider: 'AWS',
      region: 'us-east-1',
      cpuCores: 4,
      ramGb: 16,
      storageGb: 250,
      ipAddress: '10.30.9.99',
      status: ServerStatus.STOPPED,
      cpuUsage: 0,
      ramUsage: 0,
      lastMetricAt: new Date(),
      projectId: telemetryProject.id,
    }),
  ]);

  await appRepo.save([
    appRepo.create({
      name: 'checkout-gateway',
      version: 'v3.4.2',
      status: ApplicationStatus.RUNNING,
      serverId: apiServer.id,
      environmentId: prodEnv.id,
    }),
    appRepo.create({
      name: 'ledger-reconciler',
      version: 'v2.1.0',
      status: ApplicationStatus.RUNNING,
      serverId: dbServer.id,
      environmentId: stagingEnv.id,
    }),
    appRepo.create({
      name: 'mqtt-collector',
      version: 'v1.9.4',
      status: ApplicationStatus.RUNNING,
      serverId: workerServer.id,
      environmentId: devEnv.id,
    }),
  ]);

  await ruleRepo.save([
    ruleRepo.create({
      name: 'High CPU Critical',
      metricType: MetricType.CPU,
      threshold: 90,
      severity: AlertSeverity.CRITICAL,
      isEnabled: true,
      serverId: apiServer.id,
    }),
    ruleRepo.create({
      name: 'High RAM Warning',
      metricType: MetricType.RAM,
      threshold: 85,
      severity: AlertSeverity.WARNING,
      isEnabled: true,
      serverId: dbServer.id,
    }),
    ruleRepo.create({
      name: 'Edge CPU Warning',
      metricType: MetricType.CPU,
      threshold: 80,
      severity: AlertSeverity.WARNING,
      isEnabled: true,
      serverId: workerServer.id,
    }),
  ]);

  const now = Date.now();
  const seedMetrics: Metric[] = [];
  for (let i = 10; i >= 1; i--) {
    const ts = new Date(now - i * 10000);
    for (const s of [apiServer, dbServer, workerServer, standbyServer]) {
      const stopped = s.status === ServerStatus.STOPPED;
      seedMetrics.push(
        metricRepo.create({
          serverId: s.id,
          cpuUsage: stopped ? 0 : Number((35 + Math.random() * 25).toFixed(2)),
          ramUsage: stopped ? 0 : Number((45 + Math.random() * 25).toFixed(2)),
          isAvailable: !stopped,
          recordedAt: ts,
        }),
      );
    }
  }
  await metricRepo.save(seedMetrics);

  console.log('CloudOps Manager database seeded successfully.');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
