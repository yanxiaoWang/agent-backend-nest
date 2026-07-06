import { Module } from '@nestjs/common';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';
import { PrismaService, RedisService, ConfigService } from '@agent/core';
import { SyncTaskScheduler } from './sync-task.scheduler.js';

@Module({
  controllers: [SyncController],
  providers: [SyncService, PrismaService, RedisService, ConfigService, SyncTaskScheduler],
  exports: [SyncService],
})
export class SyncModule {}
