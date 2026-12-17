import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AlertsService } from '../alerts/alerts.service.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Server } from '../servers/entities/server.entity.js';
import { QueryMetricsDto } from './dto/query-metrics.dto.js';
import { Metric } from './entities/metric.entity.js';

export interface ServerMetricsSummary {
  sampleCount: number;
  availabilityPct: number;
  avgCpu: number;
  avgRam: number;
  maxCpu: number;
  maxRam: number;
}

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);
  private isCollecting = false;

  constructor(
    @InjectRepository(Metric)
    private readonly metricsRepo: Repository<Metric>,
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    private readonly alertsService: AlertsService,
    private readonly dataSource: DataSource,
  ) {}

  @Interval(10000)
  async handleScheduledMonitoring(): Promise<void> {
    if (process.env.NODE_ENV === 'test' || this.isCollecting) {
      return;
    }

    this.isCollecting = true;
    try {
      await this.runMonitoringCycle();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Monitoring cycle skipped: ${message}`);
    } finally {
      this.isCollecting = false;
    }
  }

  async runMonitoringCycle(): Promise<{
    processedServers: number;
    timestamp: string;
  }> {
    const servers = await this.serversRepo.find();
    const now = new Date();

    for (const server of servers) {
      await this.dataSource.transaction(async (manager) => {
        const serversRepo = manager.getRepository(Server);
        const metricsRepo = manager.getRepository(Metric);

        const freshServer = await serversRepo.findOne({
          where: { id: server.id },
        });
        if (!freshServer) {
          return;
        }

        const isStopped = freshServer.status === ServerStatus.STOPPED;
        const cpuUsage = isStopped
          ? 0
          : this.generateNextUsage(Number(freshServer.cpuUsage), 38);
        const ramUsage = isStopped
          ? 0
          : this.generateNextUsage(Number(freshServer.ramUsage), 52);

        const metric = metricsRepo.create({
          serverId: freshServer.id,
          cpuUsage,
          ramUsage,
          isAvailable: !isStopped,
          recordedAt: now,
        });
        await metricsRepo.save(metric);

        freshServer.cpuUsage = cpuUsage;
        freshServer.ramUsage = ramUsage;
        freshServer.lastMetricAt = now;

        if (!isStopped) {
          freshServer.status = await this.alertsService.evaluateRulesWithManager(
            manager,
            freshServer,
            cpuUsage,
            ramUsage,
          );
        }

        await serversRepo.save(freshServer);
      });
    }

    return {
      processedServers: servers.length,
      timestamp: now.toISOString(),
    };
  }

  async getServerMetrics(serverId: number, query: QueryMetricsDto) {
    const server = await this.serversRepo.findOne({
      where: { id: serverId },
      relations: { project: true, alertRules: true },
    });
    if (!server) {
      throw new NotFoundException(`Server #${serverId} not found`);
    }

    const limit = query.limit ?? 60;
    const qb = this.metricsRepo
      .createQueryBuilder('metric')
      .where('metric.serverId = :serverId', { serverId })
      .orderBy('metric.recordedAt', 'DESC')
      .take(limit);

    if (query.minutes) {
      const since = new Date(Date.now() - query.minutes * 60 * 1000);
      qb.andWhere('metric.recordedAt >= :since', { since });
    }

    const latestFirst = await qb.getMany();
    const metrics = [...latestFirst].reverse();
    const summary = this.computeSummary(metrics);

    return {
      server,
      summary,
      metrics,
    };
  }

  async getOverview(projectId?: number) {
    const qb = this.serversRepo
      .createQueryBuilder('server')
      .leftJoinAndSelect('server.project', 'project')
      .orderBy('server.name', 'ASC');

    if (projectId) {
      qb.andWhere('server.projectId = :projectId', { projectId });
    }

    const servers = await qb.getMany();
    const serverIds = servers.map((s) => s.id);

    let recentMetrics: Metric[] = [];
    if (serverIds.length > 0) {
      recentMetrics = await this.metricsRepo
        .createQueryBuilder('metric')
        .where('metric.serverId IN (:...serverIds)', { serverIds })
        .orderBy('metric.recordedAt', 'DESC')
        .take(Math.min(serverIds.length * 30, 600))
        .getMany();
    }

    const availabilityByServer = new Map<number, number>();
    for (const server of servers) {
      const samples = recentMetrics.filter((m) => m.serverId === server.id);
      if (samples.length === 0) {
        availabilityByServer.set(
          server.id,
          server.status === ServerStatus.STOPPED ? 0 : 100,
        );
      } else {
        const upCount = samples.filter((m) => m.isAvailable).length;
        availabilityByServer.set(
          server.id,
          Number(((upCount / samples.length) * 100).toFixed(1)),
        );
      }
    }

    const history = this.aggregateFleetHistory(recentMetrics);

    return {
      servers: servers.map((server) =>
        Object.assign(server, {
          availabilityPct: availabilityByServer.get(server.id) ?? 100,
        }),
      ),
      history,
    };
  }

  aggregateFleetHistory(metrics: Metric[]) {
    const buckets = new Map<
      string,
      { timestamp: string; cpuSum: number; ramSum: number; count: number }
    >();

    for (const m of [...metrics].reverse()) {
      const date = new Date(m.recordedAt);
      const sec = Math.floor(date.getSeconds() / 10) * 10;
      date.setSeconds(sec, 0);
      const key = date.toISOString();
      const existing = buckets.get(key) ?? {
        timestamp: key,
        cpuSum: 0,
        ramSum: 0,
        count: 0,
      };
      existing.cpuSum += Number(m.cpuUsage);
      existing.ramSum += Number(m.ramUsage);
      existing.count += 1;
      buckets.set(key, existing);
    }

    return Array.from(buckets.values())
      .slice(-30)
      .map((b) => ({
        timestamp: b.timestamp,
        cpuUsage: Number((b.cpuSum / b.count).toFixed(2)),
        ramUsage: Number((b.ramSum / b.count).toFixed(2)),
      }));
  }

  private computeSummary(metrics: Metric[]): ServerMetricsSummary {
    if (metrics.length === 0) {
      return {
        sampleCount: 0,
        availabilityPct: 0,
        avgCpu: 0,
        avgRam: 0,
        maxCpu: 0,
        maxRam: 0,
      };
    }

    let cpuSum = 0;
    let ramSum = 0;
    let maxCpu = 0;
    let maxRam = 0;
    let upCount = 0;

    for (const m of metrics) {
      const cpu = Number(m.cpuUsage);
      const ram = Number(m.ramUsage);
      cpuSum += cpu;
      ramSum += ram;
      if (cpu > maxCpu) maxCpu = cpu;
      if (ram > maxRam) maxRam = ram;
      if (m.isAvailable) upCount += 1;
    }

    return {
      sampleCount: metrics.length,
      availabilityPct: Number(((upCount / metrics.length) * 100).toFixed(1)),
      avgCpu: Number((cpuSum / metrics.length).toFixed(2)),
      avgRam: Number((ramSum / metrics.length).toFixed(2)),
      maxCpu: Number(maxCpu.toFixed(2)),
      maxRam: Number(maxRam.toFixed(2)),
    };
  }

  private generateNextUsage(previous: number, baseline: number): number {
    const base = previous > 0 ? previous : baseline;
    const isSpike = Math.random() < 0.08;
    const next = isSpike
      ? 82 + Math.random() * 17
      : base * 0.7 + baseline * 0.3 + (Math.random() * 22 - 11);

    const clamped = Math.min(99.5, Math.max(5, next));
    return Number(clamped.toFixed(2));
  }
}
