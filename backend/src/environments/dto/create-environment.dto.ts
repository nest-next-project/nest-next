import { IsEnum, IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';
import { EnvironmentType } from '../../common/enums/environment-type.enum.js';

export class CreateEnvironmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsEnum(EnvironmentType)
  type: EnvironmentType;

  @IsInt()
  @IsPositive()
  projectId: number;
}
