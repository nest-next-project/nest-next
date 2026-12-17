import { IsEnum, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';
import { ServerStatus } from '../../common/enums/server-status.enum.js';

export class QueryServersDto {
  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsOptional()
  @IsInt()
  @IsPositive()
  projectId?: number;

  @IsOptional()
  @IsString()
  search?: string;
}
