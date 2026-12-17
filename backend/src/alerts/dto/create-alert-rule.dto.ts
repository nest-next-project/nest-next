import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AlertSeverity } from '../../common/enums/alert-severity.enum.js';
import { MetricType } from '../../common/enums/metric-type.enum.js';

export class CreateAlertRuleDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsEnum(MetricType)
  metricType: MetricType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(100)
  threshold: number;

  @IsEnum(AlertSeverity)
  severity: AlertSeverity;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @IsInt()
  @IsPositive()
  serverId: number;
}
