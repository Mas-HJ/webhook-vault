import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../common/prisma.service';
import { signPayload } from '../common/crypto.utils';
import { WebhookJobData, SIGNATURE_HEADER, TIMESTAMP_HEADER, EVENT_TYPE_HEADER } from '@webhook-vault/shared';

@Injectable()
export class WebhookProcessor {
  constructor(private prisma: PrismaService) {}

  /**
   * Process a webhook delivery job
   * This is where the actual HTTP call to the customer's endpoint happens
   */
  async process(job: Job<WebhookJobData>) {
    const { deliveryId, endpointUrl, endpointSecret, eventType, payload } = job.data;

    // Update delivery status to processing
    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status: 'processing',
        attempts: { increment: 1 },
      },
    });

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(payload, endpointSecret, timestamp);

    try {
      // Make the HTTP request with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'WebhookVault/1.0',
          [SIGNATURE_HEADER]: signature,
          [TIMESTAMP_HEADER]: timestamp.toString(),
          [EVENT_TYPE_HEADER]: eventType,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Check if successful (2xx status code)
      if (response.ok) {
        await this.prisma.delivery.update({
          where: { id: deliveryId },
          data: {
            status: 'success',
            lastStatusCode: response.status,
            lastError: null,
            completedAt: new Date(),
          },
        });

        return { success: true, statusCode: response.status };
      }

      // Non-2xx response - will retry
      const errorBody = await response.text().catch(() => 'Unable to read response body');
      const errorMessage = `HTTP ${response.status}: ${errorBody.substring(0, 500)}`;

      await this.updateFailedDelivery(deliveryId, response.status, errorMessage, job);

      throw new Error(errorMessage);
    } catch (error) {
      // Network error, timeout, or other failure
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      // Don't double-update if we already updated in the non-2xx case
      if (!errorMessage.startsWith('HTTP ')) {
        await this.updateFailedDelivery(deliveryId, null, errorMessage, job);
      }

      throw error; // Re-throw to trigger BullMQ retry
    }
  }

  private async updateFailedDelivery(
    deliveryId: string,
    statusCode: number | null,
    errorMessage: string,
    job: Job<WebhookJobData>,
  ) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
    });

    const isLastAttempt = job.attemptsMade >= (delivery?.maxAttempts ?? 5);

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status: isLastAttempt ? 'failed' : 'pending',
        lastStatusCode: statusCode,
        lastError: errorMessage,
        nextRetryAt: isLastAttempt ? null : this.calculateNextRetry(job.attemptsMade),
      },
    });
  }

  private calculateNextRetry(attemptsMade: number): Date {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s
    const delayMs = Math.pow(2, attemptsMade) * 1000;
    return new Date(Date.now() + delayMs);
  }
}
