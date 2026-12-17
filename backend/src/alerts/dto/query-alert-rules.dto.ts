import { IsBoolean, IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';
import { AlertSeverity } from '../../common/enums/alert-severity.enum.js';
import { MetricType } from '../../common/enums/metric-type.enum.js';

export class QueryAlertRulesDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  serverId?: number;

  @IsOptional()
  @IsEnum(MetricType)
  metricType?: MetricType;

  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
