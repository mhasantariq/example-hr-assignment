import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ManagerDecisionDto {
  @ApiProperty({ example: 'mgr-1' })
  @IsString()
  @IsNotEmpty()
  managerId!: string;

  @ApiProperty({ example: 'approve-req-123' })
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;

  @ApiPropertyOptional({ example: 'Approved based on team coverage.' })
  @IsString()
  @IsOptional()
  comment?: string;
}
