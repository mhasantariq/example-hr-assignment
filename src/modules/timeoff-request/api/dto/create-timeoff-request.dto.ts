import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTimeoffRequestDto {
  @ApiProperty({ example: 'emp-1' })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({ example: 'loc-1' })
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'annual' })
  @IsString()
  @IsNotEmpty()
  leaveType!: string;

  @ApiProperty({ example: '2026-05-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ example: '2026-05-03' })
  @IsDateString()
  endDate!: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(0.5)
  @Max(365)
  requestedUnits!: number;

  @ApiPropertyOptional({ example: 'Family event' })
  @IsString()
  @IsOptional()
  reason?: string;
}
