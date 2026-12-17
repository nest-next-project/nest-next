import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { UpdateTeamDto } from './dto/update-team.dto.js';
import { Team } from './entities/team.entity.js';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async findAll(search?: string): Promise<Team[]> {
    const qb = this.teamsRepo
      .createQueryBuilder('team')
      .leftJoinAndSelect('team.members', 'members')
      .leftJoinAndSelect('team.projects', 'projects')
      .orderBy('team.createdAt', 'DESC');

    if (search?.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(team.name) LIKE :term OR LOWER(COALESCE(team.description, \'\')) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<Team> {
    const team = await this.teamsRepo.findOne({
      where: { id },
      relations: { members: true, projects: true },
    });
    if (!team) {
      throw new NotFoundException(`Team #${id} not found`);
    }
    return team;
  }

  async create(dto: CreateTeamDto): Promise<Team> {
    const name = dto.name.trim();
    const existing = await this.teamsRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException(`Team "${name}" already exists`);
    }

    const team = this.teamsRepo.create({
      name,
      description: dto.description?.trim() || null,
    });

    const saved = await this.teamsRepo.save(team);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateTeamDto): Promise<Team> {
    const team = await this.findOne(id);

    if (dto.name !== undefined) {
      const normalizedName = dto.name.trim();
      const existing = await this.teamsRepo.findOne({
        where: { name: normalizedName },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Team "${normalizedName}" already exists`);
      }
      team.name = normalizedName;
    }

    if (dto.description !== undefined) {
      team.description = dto.description?.trim() || null;
    }

    await this.teamsRepo.save(team);
    return this.findOne(id);
  }

  async addMember(teamId: number, userId: number): Promise<Team> {
    await this.findOne(teamId);
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User #${userId} not found`);
    }

    user.teamId = teamId;
    await this.usersRepo.save(user);
    return this.findOne(teamId);
  }

  async removeMember(teamId: number, userId: number): Promise<Team> {
    await this.findOne(teamId);
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User #${userId} not found`);
    }
    if (user.teamId !== teamId) {
      throw new BadRequestException(`User #${userId} is not a member of team #${teamId}`);
    }

    user.teamId = null;
    await this.usersRepo.save(user);
    return this.findOne(teamId);
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const team = await this.findOne(id);
    await this.teamsRepo.remove(team);
    return { deleted: true, id };
  }
}
