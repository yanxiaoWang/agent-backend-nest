import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { SyncModule } from './sync/sync.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    ScheduleModule.forRoot(),
    SyncModule,
  ],
  providers: [PrismaService, RedisService],
})
export class AppModule {}
