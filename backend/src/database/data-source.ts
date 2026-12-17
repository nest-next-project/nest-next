import 'reflect-metadata';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { Team } from '../teams/entities/team.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Project } from '../projects/entities/project.entity.js';
import { Environment } from '../environments/entities/environment.entity.js';
import { Server } from '../servers/entities/server.entity.js';
import { Application } from '../applications/entities/application.entity.js';
import { Metric } from '../monitoring/entities/metric.entity.js';
import { AlertRule } from '../alerts/entities/alert-rule.entity.js';
import { Alert } from '../alerts/entities/alert.entity.js';

function loadEnvFile(): void {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    return;
  }
  const content = readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? '3306'),
  username: process.env.DB_USERNAME ?? 'cloudops_user',
  password: process.env.DB_PASSWORD ?? 'cloudops_secure_password',
  database: process.env.DB_DATABASE ?? 'cloudops_manager',
  charset: 'utf8mb4',
  timezone: 'Z',
  extra: {
    allowPublicKeyRetrieval:
      (process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL ?? 'true') === 'true',
  },
  synchronize: false,
  entities: [
    Team,
    User,
    Project,
    Environment,
    Server,
    Application,
    Metric,
    AlertRule,
    Alert,
  ],
  migrations: ['dist/database/migrations/*.js'],
});
