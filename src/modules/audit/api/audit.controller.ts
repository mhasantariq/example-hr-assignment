import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RoleGuard } from '../../../common/guards/role.guard';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';

@Controller('ops/audit-logs')
@UseGuards(RoleGuard)
@Roles('ops')
@ApiTags('Operations')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (ops)',
})
export class AuditController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Get()
  @ApiOperation({ summary: 'List audit logs' })
  @ApiOkResponse({ description: 'Returns recent audit entries' })
  list() {
    return this.timeoffService.listAuditLogs();
  }
}
