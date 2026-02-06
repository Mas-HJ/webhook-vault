import { Module, OnModuleDestroy, OnModuleInit, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { WebhookProcessor } from './webhook.processor';
import { QueueService } from './queue.service';

export const WEBHOOK_QUEUE = 'webhooks';

@Module({
  providers: [
    // Redis connection for BullMQ
    {
      provide: 'REDIS_CONNECTION',
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL', 'redis://localhost:6379');
        return new Redis(redisUrl, {
          maxRetriesPerRequest: null, // Required by BullMQ
        });
      },
      inject: [ConfigService],
    },
    // BullMQ Queue instance
    {
      provide: 'WEBHOOK_QUEUE',
      useFactory: (redis: Redis) => {
        return new Queue(WEBHOOK_QUEUE, {
          connection: redis,
          defaultJobOptions: {
            attempts: 5,
            backoff: {
              type: 'exponential',
              delay: 1000, // Start with 1 second
            },
            removeOnComplete: {
              count: 1000, // Keep last 1000 completed jobs
              age: 24 * 3600, // Keep for 24 hours
            },
            removeOnFail: {
              count: 5000, // Keep more failed jobs for debugging
            },
          },
        });
      },
      inject: ['REDIS_CONNECTION'],
    },
    WebhookProcessor,
    QueueService,
  ],
  exports: ['WEBHOOK_QUEUE', QueueService],
})
export class QueueModule implements OnModuleInit, OnModuleDestroy {
  private worker: Worker;

  constructor(
    private webhookProcessor: WebhookProcessor,
    @Inject('REDIS_CONNECTION') private readonly redis: Redis,
  ) {}

  async onModuleInit() {
    // Start the worker that processes webhook jobs
    this.worker = new Worker(
      WEBHOOK_QUEUE,
      async (job) => {
        return this.webhookProcessor.process(job);
      },
      {
        connection: this.redis,
        concurrency: 10, // Process 10 jobs in parallel
      },
    );

    // Log worker events
    this.worker.on('completed', (job) => {
      console.log(`✅ Webhook delivered: ${job.id}`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`❌ Webhook failed: ${job?.id}`, err.message);
    });

    console.log('🚀 Webhook worker started');
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.redis?.quit();
  }
}
