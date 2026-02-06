import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { generateApiKey, hashApiKey } from '../common/crypto.utils';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new API key
   * Returns the full key only once - it cannot be retrieved later
   */
  async createApiKey(name: string) {
    const { key, keyHash, keyPrefix } = generateApiKey();

    const apiKey = await this.prisma.apiKey.create({
      data: {
        name,
        keyHash,
        keyPrefix,
      },
    });

    return {
      id: apiKey.id,
      name: apiKey.name,
      key, // Only returned on creation!
      keyPrefix: apiKey.keyPrefix,
      createdAt: apiKey.createdAt,
    };
  }

  /**
   * Validate an API key and update last used timestamp
   */
  async validateApiKey(key: string): Promise<boolean> {
    const keyHash = hashApiKey(key);

    const apiKey = await this.prisma.apiKey.findUnique({
      where: { keyHash },
    });

    if (!apiKey || !apiKey.isActive) {
      return false;
    }

    // Update last used timestamp (fire and forget)
    this.prisma.apiKey
      .update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date() },
      })
      .catch(() => {
        // Ignore errors - this is non-critical
      });

    return true;
  }

  /**
   * List all API keys (without the actual key values)
   */
  async listApiKeys() {
    return this.prisma.apiKey.findMany({
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        isActive: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Revoke an API key
   */
  async revokeApiKey(id: string) {
    return this.prisma.apiKey.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
