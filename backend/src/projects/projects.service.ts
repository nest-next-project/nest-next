import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from '../teams/entities/team.entity.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { QueryProjectsDto } from './dto/query-projects.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { Project } from './entities/project.entity.js';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
  ) {}

  async findAll(query: QueryProjectsDto): Promise<Project[]> {
    const qb = this.projectsRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.team', 'team')
      .leftJoinAndSelect('project.environments', 'environments')
      .leftJoinAndSelect('project.servers', 'servers')
      .orderBy('project.createdAt', 'DESC');

    if (query.teamId) {
      qb.andWhere('project.teamId = :teamId', { teamId: query.teamId });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(project.name) LIKE :term OR LOWER(COALESCE(project.description, \'\')) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Project> {
    const project = await this.projectsRepo.findOne({
      where: { id },
      relations: {
        team: { members: true },
        environments: { applications: true },
        servers: { applications: true },
      },
    });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }
    return project;
  }

  async create(dto: CreateProjectDto): Promise<Project> {
    if (dto.teamId !== undefined && dto.teamId !== null) {
      await this.ensureTeamExists(dto.teamId);
    }

    const project = this.projectsRepo.create({
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      teamId: dto.teamId ?? null,
    });

    const saved = await this.projectsRepo.save(project);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateProjectDto): Promise<Project> {
    const project = await this.projectsRepo.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }

    if (dto.name !== undefined) {
      project.name = dto.name.trim();
    }

    if (dto.description !== undefined) {
      project.description = dto.description?.trim() || null;
    }

    if (dto.teamId !== undefined) {
      if (dto.teamId !== null) {
        await this.ensureTeamExists(dto.teamId);
      }
      project.teamId = dto.teamId;
    }

    await this.projectsRepo.save(project);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const project = await this.projectsRepo.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }
    await this.projectsRepo.remove(project);
    return { deleted: true, id };
  }

  private async ensureTeamExists(teamId: number): Promise<void> {
    const team = await this.teamsRepo.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException(`Team #${teamId} not found`);
    }
  }
}
