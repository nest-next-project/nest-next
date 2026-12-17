import { IsEnum, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';
import { ApplicationStatus } from '../../common/enums/application-status.enum.js';
import { EnvironmentType } from '../../common/enums/environment-type.enum.js';

export class QueryApplicationsDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  serverId?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  environmentId?: number;

  @IsOptional()
  @IsEnum(EnvironmentType)
  environmentType?: EnvironmentType;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional()
  @IsString()
  search?: string;
}
