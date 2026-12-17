import {
  IsEnum,
  IsIP,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ServerStatus } from '../../common/enums/server-status.enum.js';

export class CreateServerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  provider: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  region: string;

  @IsInt()
  @Min(1)
  @Max(1024)
  cpuCores: number;

  @IsInt()
  @Min(1)
  @Max(16384)
  ramGb: number;

  @IsInt()
  @Min(1)
  @Max(1048576)
  storageGb: number;

  @IsIP()
  ipAddress: string;

  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsInt()
  @IsPositive()
  projectId: number;
}
