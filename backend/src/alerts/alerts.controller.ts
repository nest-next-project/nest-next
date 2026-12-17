import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { AlertsService } from './alerts.service.js';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto.js';
import { QueryAlertRulesDto } from './dto/query-alert-rules.dto.js';
import { QueryAlertsDto } from './dto/query-alerts.dto.js';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto.js';

@Controller('alerts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get('rules')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  findAllRules(@Query() query: QueryAlertRulesDto) {
    return this.alertsService.findAllRules(query);
  }

  @Get('rules/:id')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  findRule(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.findRule(id);
  }

  @Post('rules')
  @Roles(Role.ADMIN, Role.DEVOPS)
  createRule(@Body() dto: CreateAlertRuleDto) {
    return this.alertsService.createRule(dto);
  }

  @Patch('rules/:id')
  @Roles(Role.ADMIN, Role.DEVOPS)
  updateRule(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAlertRuleDto,
  ) {
    return this.alertsService.updateRule(id, dto);
  }

  @Delete('rules/:id')
  @Roles(Role.ADMIN, Role.DEVOPS)
  removeRule(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.removeRule(id);
  }

  @Get()
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  findAllAlerts(@Query() query: QueryAlertsDto) {
    return this.alertsService.findAllAlerts(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  findAlert(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.findAlert(id);
  }

  @Patch(':id/acknowledge')
  @Roles(Role.ADMIN, Role.DEVOPS)
  acknowledgeAlert(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.alertsService.acknowledgeAlert(id, userId);
  }

  @Patch(':id/resolve')
  @Roles(Role.ADMIN, Role.DEVOPS)
  resolveAlert(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('id') userId: number,
  ) {
    return this.alertsService.resolveAlert(id, userId);
  }
}
