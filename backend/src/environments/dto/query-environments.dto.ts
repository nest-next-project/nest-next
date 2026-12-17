import { IsEnum, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';
import { EnvironmentType } from '../../common/enums/environment-type.enum.js';

export class QueryEnvironmentsDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  projectId?: number;

  @IsOptional()
  @IsEnum(EnvironmentType)
  type?: EnvironmentType;

  @IsOptional()
  @IsString()
  search?: string;
}
