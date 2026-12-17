import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity.js';
import { CreateEnvironmentDto } from './dto/create-environment.dto.js';
import { QueryEnvironmentsDto } from './dto/query-environments.dto.js';
import { UpdateEnvironmentDto } from './dto/update-environment.dto.js';
import { Environment } from './entities/environment.entity.js';

@Injectable()
export class EnvironmentsService {
  constructor(
    @InjectRepository(Environment)
    private readonly environmentsRepo: Repository<Environment>,
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
  ) {}

  async findAll(query: QueryEnvironmentsDto): Promise<Environment[]> {
    const qb = this.environmentsRepo
      .createQueryBuilder('env')
      .leftJoinAndSelect('env.project', 'project')
      .leftJoinAndSelect('env.applications', 'applications')
      .orderBy('env.createdAt', 'DESC');

    if (query.projectId) {
      qb.andWhere('env.projectId = :projectId', { projectId: query.projectId });
    }

    if (query.type) {
      qb.andWhere('env.type = :type', { type: query.type });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere('LOWER(env.name) LIKE :term', { term });
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Environment> {
    const env = await this.environmentsRepo.findOne({
      where: { id },
      relations: { project: true, applications: { server: true } },
    });
    if (!env) {
      throw new NotFoundException(`Environment #${id} not found`);
    }
    return env;
  }

  async create(dto: CreateEnvironmentDto): Promise<Environment> {
    await this.ensureProjectExists(dto.projectId);

    const name = dto.name.trim();
    const duplicate = await this.environmentsRepo.findOne({
      where: { projectId: dto.projectId, name },
    });
    if (duplicate) {
      throw new ConflictException(
        `Environment "${name}" already exists in project #${dto.projectId}`,
      );
    }

    const env = this.environmentsRepo.create({
      name,
      type: dto.type,
      projectId: dto.projectId,
    });

    const saved = await this.environmentsRepo.save(env);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateEnvironmentDto): Promise<Environment> {
    const env = await this.environmentsRepo.findOne({ where: { id } });
    if (!env) {
      throw new NotFoundException(`Environment #${id} not found`);
    }

    const nextProjectId = dto.projectId ?? env.projectId;
    const nextName = dto.name !== undefined ? dto.name.trim() : env.name;

    if (dto.projectId !== undefined) {
      await this.ensureProjectExists(dto.projectId);
    }

    if (nextProjectId !== env.projectId || nextName !== env.name) {
      const duplicate = await this.environmentsRepo.findOne({
        where: { projectId: nextProjectId, name: nextName },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `Environment "${nextName}" already exists in project #${nextProjectId}`,
        );
      }
    }

    env.projectId = nextProjectId;
    env.name = nextName;
    if (dto.type !== undefined) {
      env.type = dto.type;
    }

    await this.environmentsRepo.save(env);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const env = await this.environmentsRepo.findOne({ where: { id } });
    if (!env) {
      throw new NotFoundException(`Environment #${id} not found`);
    }
    await this.environmentsRepo.remove(env);
    return { deleted: true, id };
  }

  private async ensureProjectExists(projectId: number): Promise<void> {
    const project = await this.projectsRepo.findOne({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project #${projectId} not found`);
    }
  }
}
