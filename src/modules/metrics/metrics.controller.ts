import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleGuard } from '../../common/guards/role.guard';
import { MetricsService } from './metrics.service';

@Controller('ops/metrics')
@UseGuards(RoleGuard)
@ApiTags('Operations')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (ops)',
})
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @Roles('ops')
  @ApiOperation({ summary: 'Get operational counters' })
  @ApiOkResponse({ description: 'Key metrics snapshot' })
  getMetrics(): Record<string, number> {
    return this.metricsService.snapshot();
  }
}
