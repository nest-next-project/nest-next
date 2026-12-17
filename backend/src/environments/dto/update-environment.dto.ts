import { IsEnum, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { EnvironmentType } from '../../common/enums/environment-type.enum.js';

export class UpdateEnvironmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsEnum(EnvironmentType)
  type?: EnvironmentType;

  @IsOptional()
  @IsInt()
  @IsPositive()
  projectId?: number;
}
