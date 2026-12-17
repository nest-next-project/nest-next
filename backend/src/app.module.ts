import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AlertsModule } from './alerts/alerts.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ApplicationsModule } from './applications/applications.module.js';
import { AuthModule } from './auth/auth.module.js';
import { getTypeOrmConfig } from './config/database.config.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { EnvironmentsModule } from './environments/environments.module.js';
import { MonitoringModule } from './monitoring/monitoring.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { ServersModule } from './servers/servers.module.js';
import { TeamsModule } from './teams/teams.module.js';
import { UsersModule } from './users/users.module.js';
import { Team } from './teams/entities/team.entity.js';
import { User } from './users/entities/user.entity.js';
import { Project } from './projects/entities/project.entity.js';
import { Environment } from './environments/entities/environment.entity.js';
import { Server } from './servers/entities/server.entity.js';
import { Application } from './applications/entities/application.entity.js';
import { Metric } from './monitoring/entities/metric.entity.js';
import { AlertRule } from './alerts/entities/alert-rule.entity.js';
import { Alert } from './alerts/entities/alert.entity.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getTypeOrmConfig,
    }),
    TypeOrmModule.forFeature([
      Team,
      User,
      Project,
      Environment,
      Server,
      Application,
      Metric,
      AlertRule,
      Alert,
    ]),
    AuthModule,
    UsersModule,
    TeamsModule,
    ProjectsModule,
    EnvironmentsModule,
    ServersModule,
    ApplicationsModule,
    AlertsModule,
    MonitoringModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
