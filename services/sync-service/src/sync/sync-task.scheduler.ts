import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SyncService } from './sync.service.js';

@Injectable()
export class SyncTaskScheduler implements OnModuleInit {
  constructor(private syncService: SyncService) {}

  onModuleInit() {
    console.log('Sync task scheduler initialized');
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlySync() {
    console.log('Starting hourly sync...');
    try {
      await this.syncService.syncAll();
      console.log('Hourly sync completed');
    } catch (error) {
      console.error('Hourly sync failed:', error);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleDailySync() {
    console.log('Starting daily sync...');
    try {
      await this.syncService.syncAll();
      console.log('Daily sync completed');
    } catch (error) {
      console.error('Daily sync failed:', error);
    }
  }

  @Cron('0 0 4 * * *')
  async handleEarlyMorningSync() {
    console.log('Starting early morning sync...');
    try {
      await this.syncService.syncAll();
      console.log('Early morning sync completed');
    } catch (error) {
      console.error('Early morning sync failed:', error);
    }
  }
}
