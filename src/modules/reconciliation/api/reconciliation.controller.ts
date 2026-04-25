import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RoleGuard } from '../../../common/guards/role.guard';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';

@Controller('ops/reconciliation/cases')
@UseGuards(RoleGuard)
@Roles('ops')
@ApiTags('Reconciliation')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (ops)',
})
export class ReconciliationController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Get()
  @ApiOperation({ summary: 'List reconciliation cases' })
  @ApiOkResponse({ description: 'Returns reconciliation backlog' })
  list() {
    return this.timeoffService.listReconciliationCases();
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Resolve reconciliation case' })
  @ApiOkResponse({ schema: { example: { resolved: true } } })
  resolve(@Param('id') id: string) {
    return this.timeoffService.resolveReconciliationCase(id);
  }
}
