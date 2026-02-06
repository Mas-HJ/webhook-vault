import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { EndpointsService } from '../endpoints/endpoints.service';
import { QueueService } from '../queue/queue.service';
import { SendWebhookDto } from './deliveries.dto';
import { DeliveryStatus, WebhookJobData } from '@webhook-vault/shared';

@Injectable()
export class DeliveriesService {
  constructor(
    private prisma: PrismaService,
    private endpointsService: EndpointsService,
    private queueService: QueueService,
  ) {}

  /**
   * Send a webhook to an endpoint
   * Creates a delivery record and enqueues for processing
   */
  async send(dto: SendWebhookDto) {
    // Get endpoint with secret
    const endpoint = await this.endpointsService.findOneWithSecret(dto.endpointId);

    if (!endpoint.isActive) {
      throw new ConflictException('Endpoint is not active');
    }

    // Check for duplicate delivery (idempotency)
    if (dto.idempotencyKey) {
      const existing = await this.prisma.delivery.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });

      if (existing) {
        // Return existing delivery instead of creating duplicate
        return existing;
      }
    }

    // Create delivery record
    const delivery = await this.prisma.delivery.create({
      data: {
        endpointId: dto.endpointId,
        eventType: dto.eventType,
        payload: dto.payload as Prisma.InputJsonValue,
        idempotencyKey: dto.idempotencyKey,
        status: DeliveryStatus.PENDING,
      },
    });

    // Enqueue for delivery
    const jobData: WebhookJobData = {
      deliveryId: delivery.id,
      endpointId: endpoint.id,
      endpointUrl: endpoint.url,
      endpointSecret: endpoint.secret,
      eventType: dto.eventType,
      payload: dto.payload,
    };

    await this.queueService.enqueueWebhook(jobData);

    return delivery;
  }

  /**
   * Get all deliveries with filtering and pagination
   */
  async findAll(options: {
    endpointId?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { endpointId, status, page = 1, pageSize = 20 } = options;
    const skip = (page - 1) * pageSize;

    const where = {
      ...(endpointId && { endpointId }),
      ...(status && { status }),
    };

    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          endpoint: {
            select: { url: true, description: true },
          },
        },
      }),
      this.prisma.delivery.count({ where }),
    ]);

    return {
      data: deliveries,
      total,
      page,
      pageSize,
      hasMore: skip + deliveries.length < total,
    };
  }

  /**
   * Get a single delivery by ID
   */
  async findOne(id: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: {
        endpoint: {
          select: { url: true, description: true },
        },
      },
    });

    if (!delivery) {
      throw new NotFoundException(`Delivery ${id} not found`);
    }

    return delivery;
  }

  /**
   * Manually retry a failed delivery
   */
  async retry(id: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: { endpoint: true },
    });

    if (!delivery) {
      throw new NotFoundException(`Delivery ${id} not found`);
    }

    if (delivery.status === DeliveryStatus.SUCCESS) {
      throw new ConflictException('Cannot retry a successful delivery');
    }

    if (delivery.status === DeliveryStatus.PROCESSING) {
      throw new ConflictException('Delivery is currently being processed');
    }

    // Reset delivery status
    await this.prisma.delivery.update({
      where: { id },
      data: {
        status: DeliveryStatus.PENDING,
        attempts: 0,
        lastError: null,
        lastStatusCode: null,
        nextRetryAt: null,
      },
    });

    // Re-enqueue
    const jobData: WebhookJobData = {
      deliveryId: delivery.id,
      endpointId: delivery.endpoint.id,
      endpointUrl: delivery.endpoint.url,
      endpointSecret: delivery.endpoint.secret,
      eventType: delivery.eventType,
      payload: delivery.payload as Record<string, unknown>,
    };

    await this.queueService.retryDelivery(id, jobData);

    return { success: true, message: 'Delivery queued for retry' };
  }

  /**
   * Get delivery statistics
   */
  async getStats() {
    const [queueStats, deliveryStats] = await Promise.all([
      this.queueService.getStats(),
      this.prisma.delivery.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    const statusCounts = deliveryStats.reduce(
      (acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      queue: queueStats,
      deliveries: {
        pending: statusCounts.pending || 0,
        processing: statusCounts.processing || 0,
        success: statusCounts.success || 0,
        failed: statusCounts.failed || 0,
      },
    };
  }
}
