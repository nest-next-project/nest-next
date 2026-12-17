import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Alert } from '../alerts/entities/alert.entity.js';
import { Application } from '../applications/entities/application.entity.js';
import { AlertSeverity } from '../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../common/enums/alert-status.enum.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { MonitoringService } from '../monitoring/monitoring.service.js';
import { Project } from '../projects/entities/project.entity.js';
import { Team } from '../teams/entities/team.entity.js';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
    @InjectRepository(Application)
    private readonly applicationsRepo: Repository<Application>,
    @InjectRepository(Alert)
    private readonly alertsRepo: Repository<Alert>,
    private readonly monitoringService: MonitoringService,
  ) {}

  async getOverview(projectId?: number) {
    const [totalProjects, totalTeams, monitoringOverview, recentProjects] =
      await Promise.all([
        projectId
          ? this.projectsRepo.count({ where: { id: projectId } })
          : this.projectsRepo.count(),
        this.teamsRepo.count(),
        this.monitoringService.getOverview(projectId),
        this.projectsRepo.find({
          where: projectId ? { id: projectId } : {},
          relations: { team: true, environments: true, servers: true },
          order: { createdAt: 'DESC' },
          take: 5,
        }),
      ]);

    const servers = monitoringOverview.servers;
    const serverIds = servers.map((s) => s.id);

    const totalApplications = projectId
      ? serverIds.length > 0
        ? await this.applicationsRepo.count({
            where: { serverId: In(serverIds) },
          })
        : 0
      : await this.applicationsRepo.count();

    const alertQb = this.alertsRepo
      .createQueryBuilder('alert')
      .leftJoinAndSelect('alert.server', 'server')
      .leftJoinAndSelect('server.project', 'project')
      .leftJoinAndSelect('alert.alertRule', 'alertRule')
      .orderBy('alert.createdAt', 'DESC');

    if (projectId) {
      alertQb.andWhere('server.projectId = :projectId', { projectId });
    }

    const allFilteredAlerts = await alertQb.getMany();
    const openAlerts = allFilteredAlerts.filter(
      (a) => a.status === AlertStatus.ACTIVE || a.status === AlertStatus.ACKNOWLEDGED,
    );
    const activeAlerts = allFilteredAlerts.filter(
      (a) => a.status === AlertStatus.ACTIVE,
    );
    const criticalIncidents = openAlerts.filter(
      (a) => a.severity === AlertSeverity.CRITICAL,
    );

    const runningServers = servers.filter(
      (s) => s.status === ServerStatus.RUNNING,
    ).length;

    const statusCounts = {
      [ServerStatus.RUNNING]: 0,
      [ServerStatus.STOPPED]: 0,
      [ServerStatus.WARNING]: 0,
      [ServerStatus.ERROR]: 0,
    };
    for (const server of servers) {
      statusCounts[server.status] = (statusCounts[server.status] ?? 0) + 1;
    }

    const avgAvailability =
      servers.length > 0
        ? Number(
            (
              servers.reduce((acc, s) => acc + s.availabilityPct, 0) /
              servers.length
            ).toFixed(1),
          )
        : 0;

    return {
      stats: {
        totalProjects,
        totalTeams,
        totalServers: servers.length,
        runningServers,
        totalApplications,
        activeAlerts: activeAlerts.length,
        criticalAlerts: criticalIncidents.length,
        availabilityPct: avgAvailability,
      },
      serverStatusOverview: Object.entries(statusCounts).map(
        ([status, count]) => ({ status, count }),
      ),
      cpuOverview: servers.map((s) => ({
        serverId: s.id,
        name: s.name,
        provider: s.provider,
        status: s.status,
        cpuUsage: Number(s.cpuUsage),
      })),
      ramOverview: servers.map((s) => ({
        serverId: s.id,
        name: s.name,
        provider: s.provider,
        status: s.status,
        ramUsage: Number(s.ramUsage),
      })),
      historicalMetrics: monitoringOverview.history,
      recentAlerts: allFilteredAlerts.slice(0, 8),
      criticalIncidents: criticalIncidents.slice(0, 6),
      recentProjects,
    };
  }
}
