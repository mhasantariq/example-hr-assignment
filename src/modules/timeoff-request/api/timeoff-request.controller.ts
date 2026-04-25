import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { RoleGuard } from '../../../common/guards/role.guard';
import { TimeoffService } from '../application/timeoff.service';
import { CreateTimeoffRequestDto } from './dto/create-timeoff-request.dto';

@Controller('timeoff/requests')
@UseGuards(RoleGuard)
@ApiTags('Timeoff Requests')
@ApiHeader({
  name: 'x-user-role',
  required: true,
  description: 'Role header (employee|manager|ops)',
})
export class TimeoffRequestController {
  constructor(private readonly timeoffService: TimeoffService) {}

  @Post()
  @Roles('employee')
  @ApiOperation({ summary: 'Submit a new time-off request' })
  @ApiOkResponse({ description: 'Time-off request created' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid role' })
  create(@Body() dto: CreateTimeoffRequestDto) {
    return this.timeoffService.submitRequest(dto);
  }

  @Get(':id')
  @Roles('employee', 'manager', 'ops')
  @ApiOperation({ summary: 'Get time-off request by id' })
  @ApiOkResponse({ description: 'Time-off request details' })
  getById(@Param('id') id: string) {
    return this.timeoffService.getRequest(id);
  }
}
