import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma.module';
import { QueueModule } from './queue/queue.module';
import { EndpointsModule } from './endpoints/endpoints.module';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Load .env file and make config globally available
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Database connection
    PrismaModule,
    // BullMQ queue for webhook delivery
    QueueModule,
    // Feature modules
    AuthModule,
    EndpointsModule,
    DeliveriesModule,
  ],
})
export class AppModule {}
