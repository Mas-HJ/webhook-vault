import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { SendWebhookDto } from './deliveries.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';

@Controller('webhooks')
@UseGuards(ApiKeyGuard)
export class DeliveriesController {
  constructor(private deliveriesService: DeliveriesService) {}

  /**
   * POST /api/webhooks
   * Send a webhook to an endpoint
   */
  @Post()
  async send(@Body() dto: SendWebhookDto) {
    return this.deliveriesService.send(dto);
  }

  /**
   * GET /api/webhooks/deliveries
   * List all deliveries with filtering
   */
  @Get('deliveries')
  async findAll(
    @Query('endpointId') endpointId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.deliveriesService.findAll({
      endpointId,
      status,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    });
  }

  /**
   * GET /api/webhooks/deliveries/:id
   * Get a single delivery
   */
  @Get('deliveries/:id')
  async findOne(@Param('id') id: string) {
    return this.deliveriesService.findOne(id);
  }

  /**
   * POST /api/webhooks/deliveries/:id/retry
   * Manually retry a failed delivery
   */
  @Post('deliveries/:id/retry')
  async retry(@Param('id') id: string) {
    return this.deliveriesService.retry(id);
  }

  /**
   * GET /api/webhooks/stats
   * Get delivery statistics
   */
  @Get('stats')
  async getStats() {
    return this.deliveriesService.getStats();
  }
}
