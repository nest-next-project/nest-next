import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { AlertSeverity } from '../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../common/enums/alert-status.enum.js';
import { MetricType } from '../common/enums/metric-type.enum.js';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Server } from '../servers/entities/server.entity.js';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto.js';
import { QueryAlertRulesDto } from './dto/query-alert-rules.dto.js';
import { QueryAlertsDto } from './dto/query-alerts.dto.js';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto.js';
import { AlertRule } from './entities/alert-rule.entity.js';
import { Alert } from './entities/alert.entity.js';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly rulesRepo: Repository<AlertRule>,
    @InjectRepository(Alert)
    private readonly alertsRepo: Repository<Alert>,
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    private readonly dataSource: DataSource,
  ) {}

  async findAllRules(query: QueryAlertRulesDto): Promise<AlertRule[]> {
    const qb = this.rulesRepo
      .createQueryBuilder('rule')
      .leftJoinAndSelect('rule.server', 'server')
      .orderBy('rule.createdAt', 'DESC');

    if (query.serverId) {
      qb.andWhere('rule.serverId = :serverId', { serverId: query.serverId });
    }
    if (query.metricType) {
      qb.andWhere('rule.metricType = :metricType', { metricType: query.metricType });
    }
    if (query.severity) {
      qb.andWhere('rule.severity = :severity', { severity: query.severity });
    }
    if (query.isEnabled !== undefined) {
      qb.andWhere('rule.isEnabled = :isEnabled', { isEnabled: query.isEnabled });
    }

    return qb.getMany();
  }

  async findRule(id: number): Promise<AlertRule> {
    const rule = await this.rulesRepo.findOne({
      where: { id },
      relations: { server: true },
    });
    if (!rule) {
      throw new NotFoundException(`AlertRule #${id} not found`);
    }
    return rule;
  }

  async createRule(dto: CreateAlertRuleDto): Promise<AlertRule> {
    await this.ensureServerExists(dto.serverId);

    const rule = this.rulesRepo.create({
      name: dto.name.trim(),
      metricType: dto.metricType,
      threshold: dto.threshold,
      severity: dto.severity,
      isEnabled: dto.isEnabled ?? true,
      serverId: dto.serverId,
    });

    const saved = await this.rulesRepo.save(rule);
    return this.findRule(saved.id);
  }

  async updateRule(id: number, dto: UpdateAlertRuleDto): Promise<AlertRule> {
    const rule = await this.rulesRepo.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`AlertRule #${id} not found`);
    }

    if (dto.serverId !== undefined) {
      await this.ensureServerExists(dto.serverId);
      rule.serverId = dto.serverId;
    }
    if (dto.name !== undefined) rule.name = dto.name.trim();
    if (dto.metricType !== undefined) rule.metricType = dto.metricType;
    if (dto.threshold !== undefined) rule.threshold = dto.threshold;
    if (dto.severity !== undefined) rule.severity = dto.severity;
    if (dto.isEnabled !== undefined) rule.isEnabled = dto.isEnabled;

    await this.rulesRepo.save(rule);
    return this.findRule(id);
  }

  async removeRule(id: number): Promise<{ deleted: boolean; id: number }> {
    const rule = await this.rulesRepo.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`AlertRule #${id} not found`);
    }
    await this.rulesRepo.remove(rule);
    return { deleted: true, id };
  }

  async findAllAlerts(query: QueryAlertsDto): Promise<Alert[]> {
    const qb = this.alertsRepo
      .createQueryBuilder('alert')
      .leftJoinAndSelect('alert.server', 'server')
      .leftJoinAndSelect('server.project', 'project')
      .leftJoinAndSelect('alert.alertRule', 'alertRule')
      .leftJoinAndSelect('alert.acknowledgedBy', 'acknowledgedBy')
      .leftJoinAndSelect('alert.resolvedBy', 'resolvedBy')
      .orderBy('alert.createdAt', 'DESC');

    if (query.status) {
      qb.andWhere('alert.status = :status', { status: query.status });
    }
    if (query.severity) {
      qb.andWhere('alert.severity = :severity', { severity: query.severity });
    }
    if (query.serverId) {
      qb.andWhere('alert.serverId = :serverId', { serverId: query.serverId });
    }
    if (query.limit) {
      qb.take(query.limit);
    }

    return qb.getMany();
  }

  async findAlert(id: number): Promise<Alert> {
    const alert = await this.alertsRepo.findOne({
      where: { id },
      relations: {
        server: { project: true },
        alertRule: true,
        acknowledgedBy: true,
        resolvedBy: true,
      },
    });
    if (!alert) {
      throw new NotFoundException(`Alert #${id} not found`);
    }
    return alert;
  }

  async acknowledgeAlert(id: number, userId: number): Promise<Alert> {
    const alert = await this.alertsRepo.findOne({ where: { id } });
    if (!alert) {
      throw new NotFoundException(`Alert #${id} not found`);
    }

    if (alert.status === AlertStatus.RESOLVED) {
      throw new BadRequestException('Resolved alerts cannot be acknowledged');
    }
    if (alert.status === AlertStatus.ACKNOWLEDGED) {
      return this.findAlert(id);
    }

    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedById = userId;
    alert.acknowledgedAt = new Date();
    await this.alertsRepo.save(alert);

    return this.findAlert(id);
  }

  async resolveAlert(id: number, userId: number): Promise<Alert> {
    await this.dataSource.transaction(async (manager) => {
      const alertsRepo = manager.getRepository(Alert);
      const serversRepo = manager.getRepository(Server);

      const alert = await alertsRepo.findOne({ where: { id } });
      if (!alert) {
        throw new NotFoundException(`Alert #${id} not found`);
      }

      if (alert.status !== AlertStatus.RESOLVED) {
        alert.status = AlertStatus.RESOLVED;
        alert.resolvedById = userId;
        alert.resolvedAt = new Date();
        await alertsRepo.save(alert);
      }

      const server = await serversRepo.findOne({ where: { id: alert.serverId } });
      if (server && server.status !== ServerStatus.STOPPED) {
        const nextStatus = await this.computeServerStatusFromOpenAlerts(
          manager,
          server.id,
        );
        server.status = nextStatus;
        await serversRepo.save(server);
      }
    });

    return this.findAlert(id);
  }

  async evaluateRulesWithManager(
    manager: EntityManager,
    server: Server,
    cpuUsage: number,
    ramUsage: number,
  ): Promise<ServerStatus> {
    if (server.status === ServerStatus.STOPPED) {
      return ServerStatus.STOPPED;
    }

    const rulesRepo = manager.getRepository(AlertRule);
    const alertsRepo = manager.getRepository(Alert);

    const enabledRules = await rulesRepo.find({
      where: { serverId: server.id, isEnabled: true },
    });

    for (const rule of enabledRules) {
      const observedValue =
        rule.metricType === MetricType.CPU ? cpuUsage : ramUsage;

      if (observedValue > rule.threshold) {
        const existingOpenAlert = await alertsRepo.findOne({
          where: {
            serverId: server.id,
            alertRuleId: rule.id,
            status: In([AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED]),
          },
        });

        if (!existingOpenAlert) {
          const alert = alertsRepo.create({
            message: `${rule.metricType} usage reached ${observedValue.toFixed(1)}% (threshold > ${rule.threshold}%) on ${server.name}`,
            severity: rule.severity,
            status: AlertStatus.ACTIVE,
            metricValue: observedValue,
            alertRuleId: rule.id,
            serverId: server.id,
          });
          await alertsRepo.save(alert);
        }
      }
    }

    return this.computeServerStatusFromOpenAlerts(manager, server.id);
  }

  private async computeServerStatusFromOpenAlerts(
    manager: EntityManager,
    serverId: number,
  ): Promise<ServerStatus> {
    const alertsRepo = manager.getRepository(Alert);
    const openAlerts = await alertsRepo.find({
      where: {
        serverId,
        status: In([AlertStatus.ACTIVE, AlertStatus.ACKNOWLEDGED]),
      },
      select: { id: true, severity: true },
    });

    if (openAlerts.some((a) => a.severity === AlertSeverity.CRITICAL)) {
      return ServerStatus.ERROR;
    }
    if (openAlerts.some((a) => a.severity === AlertSeverity.WARNING)) {
      return ServerStatus.WARNING;
    }
    return ServerStatus.RUNNING;
  }

  private async ensureServerExists(serverId: number): Promise<void> {
    const server = await this.serversRepo.findOne({ where: { id: serverId } });
    if (!server) {
      throw new NotFoundException(`Server #${serverId} not found`);
    }
  }
}
