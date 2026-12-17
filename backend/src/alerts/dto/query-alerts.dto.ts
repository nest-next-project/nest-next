import { IsEnum, IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator';
import { AlertSeverity } from '../../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../../common/enums/alert-status.enum.js';

export class QueryAlertsDto {
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;

  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @IsOptional()
  @IsInt()
  @IsPositive()
  serverId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
