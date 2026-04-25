import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RoleGuard } from '../../../common/guards/role.guard';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';

class BatchRecordDto {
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

  @ApiProperty({ example: 18 })
  @IsNumber()
  availableUnits!: number;
}

class BatchSyncDto {
  @ApiProperty({ example: 'token-001' })
  @IsString()
  @IsNotEmpty()
  syncToken!: string;

  @ApiProperty({ type: [BatchRecordDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchRecordDto)
  records!: BatchRecordDto[];
}

@Controller('integrations/hcm')
@UseGuards(RoleGuard)
@ApiTags('HCM Sync')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (ops)',
})
export class HcmSyncController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Post('balances/batch')
  @Roles('ops')
  @ApiOperation({ summary: 'Ingest HCM balance snapshot batch' })
  @ApiOkResponse({
    description: 'Batch ingest result',
    schema: { example: { imported: 1, conflicts: 0 } },
  })
  ingestBatch(@Body() dto: BatchSyncDto) {
    return this.timeoffService.ingestBatch(dto);
  }
}
