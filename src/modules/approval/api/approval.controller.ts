import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RoleGuard } from '../../../common/guards/role.guard';
import { TimeoffService } from '../../timeoff-request/application/timeoff.service';
import { ManagerDecisionDto } from './dto/manager-decision.dto';

@Controller('timeoff/requests/:id')
@UseGuards(RoleGuard)
@ApiTags('Approvals')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (manager)',
})
export class ApprovalController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Post('approve')
  @Roles('manager')
  @ApiOperation({ summary: 'Approve a time-off request' })
  @ApiOkResponse({ description: 'Request transitioned after HCM check' })
  approve(@Param('id') id: string, @Body() dto: ManagerDecisionDto) {
    return this.timeoffService.approveRequest({
      requestId: id,
      managerId: dto.managerId,
      idempotencyKey: dto.idempotencyKey,
    });
  }

  @Post('reject')
  @Roles('manager')
  @ApiOperation({ summary: 'Reject a time-off request' })
  @ApiOkResponse({ description: 'Request rejected' })
  reject(@Param('id') id: string, @Body() dto: ManagerDecisionDto) {
    return this.timeoffService.rejectRequest({
      requestId: id,
      managerId: dto.managerId,
      idempotencyKey: dto.idempotencyKey,
    });
  }
}
