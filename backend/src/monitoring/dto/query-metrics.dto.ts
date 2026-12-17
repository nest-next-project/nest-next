import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryMetricsDto {
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(500)
  limit?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10080)
  minutes?: number;
}
