import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { generateSecret } from '../common/crypto.utils';
import { CreateEndpointDto, UpdateEndpointDto } from './endpoints.dto';

@Injectable()
export class EndpointsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new webhook endpoint
   */
  async create(dto: CreateEndpointDto) {
    const secret = generateSecret();

    const endpoint = await this.prisma.endpoint.create({
      data: {
        url: dto.url,
        description: dto.description,
        secret,
      },
    });

    // Return with secret - only shown once on creation
    return {
      ...endpoint,
      secret, // Important: only returned on creation
    };
  }

  /**
   * Get all endpoints (without secrets)
   */
  async findAll(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;

    const [endpoints, total] = await Promise.all([
      this.prisma.endpoint.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          url: true,
          description: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { deliveries: true },
          },
        },
      }),
      this.prisma.endpoint.count(),
    ]);

    return {
      data: endpoints.map((e) => ({
        ...e,
        deliveryCount: e._count.deliveries,
        _count: undefined,
      })),
      total,
      page,
      pageSize,
      hasMore: skip + endpoints.length < total,
    };
  }

  /**
   * Get a single endpoint by ID
   */
  async findOne(id: string) {
    const endpoint = await this.prisma.endpoint.findUnique({
      where: { id },
      select: {
        id: true,
        url: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!endpoint) {
      throw new NotFoundException(`Endpoint ${id} not found`);
    }

    return endpoint;
  }

  /**
   * Get endpoint with secret (internal use only)
   */
  async findOneWithSecret(id: string) {
    const endpoint = await this.prisma.endpoint.findUnique({
      where: { id },
    });

    if (!endpoint) {
      throw new NotFoundException(`Endpoint ${id} not found`);
    }

    return endpoint;
  }

  /**
   * Update an endpoint
   */
  async update(id: string, dto: UpdateEndpointDto) {
    await this.findOne(id); // Ensure exists

    return this.prisma.endpoint.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        url: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Delete an endpoint
   */
  async remove(id: string) {
    await this.findOne(id); // Ensure exists

    await this.prisma.endpoint.delete({
      where: { id },
    });

    return { success: true };
  }

  /**
   * Rotate the signing secret for an endpoint
   */
  async rotateSecret(id: string) {
    await this.findOne(id); // Ensure exists

    const newSecret = generateSecret();

    await this.prisma.endpoint.update({
      where: { id },
      data: { secret: newSecret },
    });

    return { secret: newSecret };
  }
}
