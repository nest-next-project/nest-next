import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { QueryMetricsDto } from './dto/query-metrics.dto.js';
import { MonitoringService } from './monitoring.service.js';

@Controller('monitoring')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('overview')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  getOverview(@Query('projectId') projectId?: string) {
    const parsedProjectId = projectId ? Number(projectId) : undefined;
    return this.monitoringService.getOverview(
      parsedProjectId && !Number.isNaN(parsedProjectId)
        ? parsedProjectId
        : undefined,
    );
  }

  @Get('servers/:serverId/metrics')
  @Roles(Role.ADMIN, Role.DEVOPS, Role.VIEWER)
  getServerMetrics(
    @Param('serverId', ParseIntPipe) serverId: number,
    @Query() query: QueryMetricsDto,
  ) {
    return this.monitoringService.getServerMetrics(serverId, query);
  }

  @Post('collect')
  @Roles(Role.ADMIN, Role.DEVOPS)
  collectNow() {
    return this.monitoringService.runMonitoringCycle();
  }
}
