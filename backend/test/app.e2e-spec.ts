import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { Role } from '../src/common/enums/role.enum.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { Team } from '../src/teams/entities/team.entity.js';
import { User } from '../src/users/entities/user.entity.js';
import { UsersModule } from '../src/users/users.module.js';

interface InMemoryUser {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  teamId: number | null;
  team: null;
  createdAt: Date;
  updatedAt: Date;
}

describe('CloudOps Auth & RBAC (HTTP e2e)', () => {
  let app: INestApplication<App>;
  let usersStore: InMemoryUser[];
  let nextUserId: number;

  const createMockUsersRepo = () => ({
    findOne: vi.fn(async (opts: { where?: { id?: number; email?: string } }) => {
      if (opts.where?.id !== undefined) {
        const found = usersStore.find((u) => u.id === opts.where!.id);
        if (!found) return null;
        const { passwordHash: _ph, ...safe } = found;
        return safe;
      }
      if (opts.where?.email !== undefined) {
        const found = usersStore.find(
          (u) => u.email.toLowerCase() === opts.where!.email!.toLowerCase(),
        );
        if (!found) return null;
        const { passwordHash: _ph, ...safe } = found;
        return safe;
      }
      return null;
    }),
    create: vi.fn((data: Partial<InMemoryUser>) => ({ ...data })),
    save: vi.fn(async (entity: Partial<InMemoryUser>) => {
      if (entity.id) {
        const idx = usersStore.findIndex((u) => u.id === entity.id);
        if (idx >= 0) {
          usersStore[idx] = { ...usersStore[idx], ...entity, updatedAt: new Date() };
          return usersStore[idx];
        }
      }
      const created: InMemoryUser = {
        id: nextUserId++,
        fullName: entity.fullName ?? '',
        email: entity.email ?? '',
        passwordHash: entity.passwordHash ?? '',
        role: entity.role ?? Role.VIEWER,
        isActive: entity.isActive ?? true,
        teamId: entity.teamId ?? null,
        team: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      usersStore.push(created);
      return created;
    }),
    remove: vi.fn(async (entity: { id: number }) => {
      usersStore = usersStore.filter((u) => u.id !== entity.id);
    }),
    createQueryBuilder: vi.fn(() => {
      let emailFilter: string | undefined;
      let idFilter: number | undefined;
      const qb = {
        addSelect: vi.fn().mockReturnThis(),
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        where: vi.fn((clause: string, params: Record<string, unknown>) => {
          if (clause.includes('email')) emailFilter = String(params.email);
          if (clause.includes('id')) idFilter = Number(params.userId);
          return qb;
        }),
        andWhere: vi.fn().mockReturnThis(),
        getOne: vi.fn(async () => {
          if (emailFilter) {
            return (
              usersStore.find(
                (u) => u.email.toLowerCase() === emailFilter!.toLowerCase(),
              ) ?? null
            );
          }
          if (idFilter !== undefined) {
            return usersStore.find((u) => u.id === idFilter) ?? null;
          }
          return null;
        }),
        getMany: vi.fn(async () =>
          usersStore.map(({ passwordHash: _ph, ...safe }) => safe),
        ),
      };
      return qb;
    }),
  });

  beforeEach(async () => {
    const adminHash = await bcrypt.hash('Admin123!', 10);
    usersStore = [
      {
        id: 1,
        fullName: 'Root Admin',
        email: 'admin@cloudops.io',
        passwordHash: adminHash,
        role: Role.ADMIN,
        isActive: true,
        teamId: null,
        team: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    nextUserId = 2;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        AuthModule,
        UsersModule,
      ],
      controllers: [AppController],
      providers: [
        AppService,
        Reflector,
        {
          provide: DataSource,
          useValue: { query: vi.fn().mockResolvedValue([{ 1: 1 }]) },
        },
      ],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue(createMockUsersRepo())
      .overrideProvider(getRepositoryToken(Team))
      .useValue({ findOne: vi.fn().mockResolvedValue(null) })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('validates DTOs and enforces JWT + RBAC across ADMIN and VIEWER', async () => {
    // Reject invalid register payload
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ fullName: 'Bad', email: 'not-an-email', password: '123' })
      .expect(400);

    // Register a new VIEWER user
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Viewer One',
        email: 'viewer@cloudops.io',
        password: 'Viewer123!',
      })
      .expect(201);

    expect(regRes.body.user.role).toBe(Role.VIEWER);
    expect(regRes.body.user.passwordHash).toBeUndefined();
    const viewerToken = regRes.body.accessToken as string;

    // Unauthenticated access to /users -> 401
    await request(app.getHttpServer()).get('/api/v1/users').expect(401);

    // VIEWER access to /users -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(403);

    // VIEWER can access /auth/me
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${viewerToken}`)
      .expect(200);
    expect(meRes.body.email).toBe('viewer@cloudops.io');

    // Login as ADMIN
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@cloudops.io', password: 'Admin123!' })
      .expect(200);
    const adminToken = loginRes.body.accessToken as string;

    // ADMIN can list users -> 200
    const usersRes = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(Array.isArray(usersRes.body)).toBe(true);
    expect(usersRes.body.length).toBe(2);
  });
});
