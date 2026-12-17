import { IsEnum, IsInt, IsOptional, IsPositive, IsString } from 'class-validator';
import { Role } from '../../common/enums/role.enum.js';

export class QueryUsersDto {
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsInt()
  @IsPositive()
  teamId?: number;

  @IsOptional()
  @IsString()
  search?: string;
}
