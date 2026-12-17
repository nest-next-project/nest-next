import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServerStatus } from '../common/enums/server-status.enum.js';
import { Project } from '../projects/entities/project.entity.js';
import { CreateServerDto } from './dto/create-server.dto.js';
import { QueryServersDto } from './dto/query-servers.dto.js';
import { UpdateServerDto } from './dto/update-server.dto.js';
import { Server } from './entities/server.entity.js';

@Injectable()
export class ServersService {
  constructor(
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
  ) {}

  async findAll(query: QueryServersDto): Promise<Server[]> {
    const qb = this.serversRepo
      .createQueryBuilder('server')
      .leftJoinAndSelect('server.project', 'project')
      .leftJoinAndSelect('server.applications', 'applications')
      .orderBy('server.createdAt', 'DESC');

    if (query.provider?.trim()) {
      qb.andWhere('LOWER(server.provider) = LOWER(:provider)', {
        provider: query.provider.trim(),
      });
    }

    if (query.region?.trim()) {
      qb.andWhere('LOWER(server.region) = LOWER(:region)', {
        region: query.region.trim(),
      });
    }

    if (query.status) {
      qb.andWhere('server.status = :status', { status: query.status });
    }

    if (query.projectId) {
      qb.andWhere('server.projectId = :projectId', { projectId: query.projectId });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(server.name) LIKE :term OR LOWER(server.ipAddress) LIKE :term OR LOWER(server.provider) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Server> {
    const server = await this.serversRepo.findOne({
      where: { id },
      relations: {
        project: { team: true },
        applications: { environment: true },
        alertRules: true,
      },
    });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }
    return server;
  }

  async create(dto: CreateServerDto): Promise<Server> {
    await this.ensureProjectExists(dto.projectId);

    const status = dto.status ?? ServerStatus.RUNNING;
    const server = this.serversRepo.create({
      name: dto.name.trim(),
      provider: dto.provider.trim(),
      region: dto.region.trim(),
      cpuCores: dto.cpuCores,
      ramGb: dto.ramGb,
      storageGb: dto.storageGb,
      ipAddress: dto.ipAddress.trim(),
      status,
      cpuUsage: 0,
      ramUsage: 0,
      projectId: dto.projectId,
    });

    const saved = await this.serversRepo.save(server);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateServerDto): Promise<Server> {
    const server = await this.serversRepo.findOne({ where: { id } });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }

    if (dto.projectId !== undefined) {
      await this.ensureProjectExists(dto.projectId);
      server.projectId = dto.projectId;
    }

    if (dto.name !== undefined) server.name = dto.name.trim();
    if (dto.provider !== undefined) server.provider = dto.provider.trim();
    if (dto.region !== undefined) server.region = dto.region.trim();
    if (dto.cpuCores !== undefined) server.cpuCores = dto.cpuCores;
    if (dto.ramGb !== undefined) server.ramGb = dto.ramGb;
    if (dto.storageGb !== undefined) server.storageGb = dto.storageGb;
    if (dto.ipAddress !== undefined) server.ipAddress = dto.ipAddress.trim();
    if (dto.status !== undefined) {
      server.status = dto.status;
      if (dto.status === ServerStatus.STOPPED) {
        server.cpuUsage = 0;
        server.ramUsage = 0;
      }
    }

    await this.serversRepo.save(server);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const server = await this.serversRepo.findOne({ where: { id } });
    if (!server) {
      throw new NotFoundException(`Server #${id} not found`);
    }
    await this.serversRepo.remove(server);
    return { deleted: true, id };
  }

  private async ensureProjectExists(projectId: number): Promise<void> {
    const project = await this.projectsRepo.findOne({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project #${projectId} not found`);
    }
  }
}
