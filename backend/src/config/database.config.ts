import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const getTypeOrmConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'mysql',
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: Number(configService.get<string>('DB_PORT', '3306')),
  username: configService.get<string>('DB_USERNAME', 'cloudops_user'),
  password: configService.get<string>('DB_PASSWORD', 'cloudops_secure_password'),
  database: configService.get<string>('DB_DATABASE', 'cloudops_manager'),
  charset: 'utf8mb4',
  timezone: 'Z',
  extra: {
    allowPublicKeyRetrieval:
      configService.get<string>('DB_ALLOW_PUBLIC_KEY_RETRIEVAL', 'true') ===
      'true',
  },
  autoLoadEntities: true,
  synchronize: false,
  migrationsRun: configService.get<string>('DB_MIGRATIONS_RUN', 'true') === 'true',
  migrations: ['dist/database/migrations/*.js'],
  retryAttempts: 15,
  retryDelay: 3000,
  logging: configService.get<string>('NODE_ENV') === 'development' ? ['error', 'warn'] : ['error'],
});
