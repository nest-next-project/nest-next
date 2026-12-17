import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  getOverview(@Query('projectId') projectId?: string) {
    const parsedProjectId = projectId ? Number(projectId) : undefined;
    return this.dashboardService.getOverview(
      parsedProjectId && !Number.isNaN(parsedProjectId)
        ? parsedProjectId
        : undefined,
    );
  }
}
