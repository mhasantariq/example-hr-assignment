import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@Controller()
@ApiTags('Health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Service health check' })
  @ApiOkResponse({
    description: 'Returns service health status',
    schema: {
      example: { status: 'ok', service: 'timeoff-microservice' },
    },
  })
  getHealth(): { status: string; service: string } {
    return this.appService.getHealth();
  }
}
