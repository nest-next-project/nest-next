import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApplicationStatus } from '../common/enums/application-status.enum.js';
import { Environment } from '../environments/entities/environment.entity.js';
import { Server } from '../servers/entities/server.entity.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';
import { QueryApplicationsDto } from './dto/query-applications.dto.js';
import { UpdateApplicationDto } from './dto/update-application.dto.js';
import { Application } from './entities/application.entity.js';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepo: Repository<Application>,
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    @InjectRepository(Environment)
    private readonly environmentsRepo: Repository<Environment>,
  ) {}

  async findAll(query: QueryApplicationsDto): Promise<Application[]> {
    const qb = this.applicationsRepo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.server', 'server')
      .leftJoinAndSelect('app.environment', 'environment')
      .leftJoinAndSelect('environment.project', 'project')
      .orderBy('app.createdAt', 'DESC');

    if (query.serverId) {
      qb.andWhere('app.serverId = :serverId', { serverId: query.serverId });
    }

    if (query.environmentId) {
      qb.andWhere('app.environmentId = :environmentId', {
        environmentId: query.environmentId,
      });
    }

    if (query.environmentType) {
      qb.andWhere('environment.type = :environmentType', {
        environmentType: query.environmentType,
      });
    }

    if (query.status) {
      qb.andWhere('app.status = :status', { status: query.status });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(app.name) LIKE :term OR LOWER(app.version) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Application> {
    const app = await this.applicationsRepo.findOne({
      where: { id },
      relations: {
        server: true,
        environment: { project: true },
      },
    });
    if (!app) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    return app;
  }

  async create(dto: CreateApplicationDto): Promise<Application> {
    await this.validateServerAndEnvironment(dto.serverId, dto.environmentId);

    const app = this.applicationsRepo.create({
      name: dto.name.trim(),
      version: dto.version.trim(),
      status: dto.status ?? ApplicationStatus.RUNNING,
      serverId: dto.serverId,
      environmentId: dto.environmentId,
    });

    const saved = await this.applicationsRepo.save(app);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateApplicationDto): Promise<Application> {
    const app = await this.applicationsRepo.findOne({ where: { id } });
    if (!app) {
      throw new NotFoundException(`Application #${id} not found`);
    }

    const nextServerId = dto.serverId ?? app.serverId;
    const nextEnvironmentId = dto.environmentId ?? app.environmentId;

    if (dto.serverId !== undefined || dto.environmentId !== undefined) {
      await this.validateServerAndEnvironment(nextServerId, nextEnvironmentId);
    }

    if (dto.name !== undefined) app.name = dto.name.trim();
    if (dto.version !== undefined) app.version = dto.version.trim();
    if (dto.status !== undefined) app.status = dto.status;
    app.serverId = nextServerId;
    app.environmentId = nextEnvironmentId;

    await this.applicationsRepo.save(app);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const app = await this.applicationsRepo.findOne({ where: { id } });
    if (!app) {
      throw new NotFoundException(`Application #${id} not found`);
    }
    await this.applicationsRepo.remove(app);
    return { deleted: true, id };
  }

  private async validateServerAndEnvironment(
    serverId: number,
    environmentId: number,
  ): Promise<void> {
    const server = await this.serversRepo.findOne({ where: { id: serverId } });
    if (!server) {
      throw new NotFoundException(`Server #${serverId} not found`);
    }

    const environment = await this.environmentsRepo.findOne({
      where: { id: environmentId },
    });
    if (!environment) {
      throw new NotFoundException(`Environment #${environmentId} not found`);
    }

    if (server.projectId !== environment.projectId) {
      throw new BadRequestException(
        'Application server and environment must belong to the same project',
      );
    }
  }
}
