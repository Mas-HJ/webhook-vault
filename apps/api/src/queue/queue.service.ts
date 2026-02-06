import { Injectable, Inject } from '@nestjs/common';
import { Queue } from 'bullmq';
import { WebhookJobData } from '@webhook-vault/shared';

@Injectable()
export class QueueService {
  constructor(
    @Inject('WEBHOOK_QUEUE')
    private webhookQueue: Queue<WebhookJobData>,
  ) {}

  /**
   * Add a webhook delivery job to the queue
   */
  async enqueueWebhook(data: WebhookJobData, options?: { delay?: number }) {
    const job = await this.webhookQueue.add('deliver', data, {
      delay: options?.delay,
      jobId: data.deliveryId, // Use delivery ID as job ID for idempotency
    });

    return job;
  }

  /**
   * Retry a failed delivery immediately
   */
  async retryDelivery(deliveryId: string, data: WebhookJobData) {
    // Remove existing job if any
    const existingJob = await this.webhookQueue.getJob(deliveryId);
    if (existingJob) {
      await existingJob.remove();
    }

    // Add new job
    return this.enqueueWebhook(data);
  }

  /**
   * Get queue statistics
   */
  async getStats() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.webhookQueue.getWaitingCount(),
      this.webhookQueue.getActiveCount(),
      this.webhookQueue.getCompletedCount(),
      this.webhookQueue.getFailedCount(),
      this.webhookQueue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
  }
}
