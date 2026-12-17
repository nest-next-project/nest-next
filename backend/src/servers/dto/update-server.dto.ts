import {
  IsEnum,
  IsIP,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ServerStatus } from '../../common/enums/server-status.enum.js';

export class UpdateServerDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  provider?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  region?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1024)
  cpuCores?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(16384)
  ramGb?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1048576)
  storageGb?: number;

  @IsOptional()
  @IsIP()
  ipAddress?: string;

  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsOptional()
  @IsInt()
  @IsPositive()
  projectId?: number;
}
