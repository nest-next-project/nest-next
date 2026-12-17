import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Server } from '../servers/entities/server.entity.js';
import { AlertsController } from './alerts.controller.js';
import { AlertsService } from './alerts.service.js';
import { AlertRule } from './entities/alert-rule.entity.js';
import { Alert } from './entities/alert.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule, Alert, Server])],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}
