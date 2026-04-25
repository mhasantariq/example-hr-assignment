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

@Controller('ops/outbox')
@UseGuards(RoleGuard)
@Roles('ops')
@ApiTags('Operations')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (ops)',
})
export class OutboxController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Get()
  @ApiOperation({ summary: 'List outbox events' })
  @ApiOkResponse({ description: 'Returns queued/published outbox events' })
  list() {
    return this.timeoffService.listOutboxEvents();
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Mark outbox event as published' })
  @ApiOkResponse({ schema: { example: { published: true } } })
  publish(@Param('id') id: string) {
    return this.timeoffService.publishOutboxEvent(id);
  }
}
