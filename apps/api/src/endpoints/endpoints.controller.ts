import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { EndpointsService } from './endpoints.service';
import { CreateEndpointDto, UpdateEndpointDto } from './endpoints.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';

@Controller('endpoints')
@UseGuards(ApiKeyGuard)
export class EndpointsController {
  constructor(private endpointsService: EndpointsService) {}

  /**
   * POST /api/endpoints
   * Create a new webhook endpoint
   */
  @Post()
  async create(@Body() dto: CreateEndpointDto) {
    return this.endpointsService.create(dto);
  }

  /**
   * GET /api/endpoints
   * List all endpoints with pagination
   */
  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.endpointsService.findAll(
      page ? parseInt(page, 10) : 1,
      pageSize ? parseInt(pageSize, 10) : 20,
    );
  }

  /**
   * GET /api/endpoints/:id
   * Get a single endpoint
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.endpointsService.findOne(id);
  }

  /**
   * PATCH /api/endpoints/:id
   * Update an endpoint
   */
  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateEndpointDto) {
    return this.endpointsService.update(id, dto);
  }

  /**
   * DELETE /api/endpoints/:id
   * Delete an endpoint
   */
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.endpointsService.remove(id);
  }

  /**
   * POST /api/endpoints/:id/rotate-secret
   * Generate a new signing secret for the endpoint
   */
  @Post(':id/rotate-secret')
  async rotateSecret(@Param('id') id: string) {
    return this.endpointsService.rotateSecret(id);
  }
}
