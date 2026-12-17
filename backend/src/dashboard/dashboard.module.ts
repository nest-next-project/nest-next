import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from '../alerts/entities/alert.entity.js';
import { Application } from '../applications/entities/application.entity.js';
import { MonitoringModule } from '../monitoring/monitoring.module.js';
import { Project } from '../projects/entities/project.entity.js';
import { Team } from '../teams/entities/team.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, Team, Application, Alert]),
    MonitoringModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
