import { IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class QueryProjectsDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  teamId?: number;

  @IsOptional()
  @IsString()
  search?: string;
}
