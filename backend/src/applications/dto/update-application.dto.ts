import {
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApplicationStatus } from '../../common/enums/application-status.enum.js';

export class UpdateApplicationDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  version?: string;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional()
  @IsInt()
  @IsPositive()
  serverId?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  environmentId?: number;
}
