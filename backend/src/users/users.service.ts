import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum.js';
import { Team } from '../teams/entities/team.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './entities/user.entity.js';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
  ) {}

  async findAll(query: QueryUsersDto): Promise<User[]> {
    const qb = this.usersRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.team', 'team')
      .orderBy('user.createdAt', 'DESC');

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.teamId) {
      qb.andWhere('user.teamId = :teamId', { teamId: query.teamId });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(user.fullName) LIKE :term OR LOWER(user.email) LIKE :term)',
        { term },
      );
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.usersRepo.findOne({
      where: { id },
      relations: { team: true },
    });
    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }
    return user;
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.team', 'team')
      .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
      .getOne();
  }

  async create(dto: CreateUserDto): Promise<User> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findOne({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException(`Email ${normalizedEmail} is already registered`);
    }

    if (dto.teamId !== undefined && dto.teamId !== null) {
      await this.ensureTeamExists(dto.teamId);
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = this.usersRepo.create({
      fullName: dto.fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: dto.role ?? Role.VIEWER,
      isActive: dto.isActive ?? true,
      teamId: dto.teamId ?? null,
    });

    const saved = await this.usersRepo.save(user);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (dto.email && dto.email.trim().toLowerCase() !== user.email) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      const existing = await this.usersRepo.findOne({
        where: { email: normalizedEmail },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Email ${normalizedEmail} is already in use`);
      }
      user.email = normalizedEmail;
    }

    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName.trim();
    }

    if (dto.role !== undefined) {
      user.role = dto.role;
    }

    if (dto.isActive !== undefined) {
      user.isActive = dto.isActive;
    }

    if (dto.teamId !== undefined) {
      if (dto.teamId !== null) {
        await this.ensureTeamExists(dto.teamId);
      }
      user.teamId = dto.teamId;
    }

    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    }

    await this.usersRepo.save(user);
    return this.findOne(id);
  }

  async updateOwnProfile(
    userId: number,
    data: { fullName?: string; newPassword?: string; currentPassword?: string },
  ): Promise<User> {
    const user = await this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user) {
      throw new NotFoundException(`User #${userId} not found`);
    }

    if (data.fullName !== undefined) {
      user.fullName = data.fullName.trim();
    }

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new BadRequestException(
          'Current password is required to set a new password',
        );
      }
      const matches = await bcrypt.compare(data.currentPassword, user.passwordHash);
      if (!matches) {
        throw new BadRequestException('Current password is incorrect');
      }
      user.passwordHash = await bcrypt.hash(data.newPassword, BCRYPT_SALT_ROUNDS);
    }

    await this.usersRepo.save(user);
    return this.findOne(userId);
  }

  async remove(id: number, currentUserId?: number): Promise<{ deleted: boolean; id: number }> {
    if (currentUserId !== undefined && id === currentUserId) {
      throw new BadRequestException('You cannot delete your own active account');
    }

    const user = await this.findOne(id);
    await this.usersRepo.remove(user);
    return { deleted: true, id };
  }

  private async ensureTeamExists(teamId: number): Promise<void> {
    const team = await this.teamsRepo.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException(`Team #${teamId} not found`);
    }
  }
}
