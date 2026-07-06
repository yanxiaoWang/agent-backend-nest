import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { RedisService } from '@agent/core';

interface TaskData {
  documentId: string;
  kbId: string;
  fileName: string;
  fileType: string;
}

@Injectable()
export class TaskQueueService implements OnModuleInit, OnModuleDestroy {
  private queueKey = 'knowledge:document:queue';
  private consumerInterval: ReturnType<typeof setInterval> | null = null;
  private taskHandler: ((task: TaskData) => Promise<void>) | null = null;

  constructor(private redisService: RedisService) {}

  onModuleInit(): void {
    this.startConsumer();
  }

  onModuleDestroy(): void {
    if (this.consumerInterval) {
      clearInterval(this.consumerInterval);
    }
  }

  setTaskHandler(handler: (task: TaskData) => Promise<void>): void {
    this.taskHandler = handler;
  }

  async addTask(data: TaskData): Promise<void> {
    const client = this.redisService.getClient();
    await client.rpush(this.queueKey, JSON.stringify(data));
  }

  async getTask(): Promise<TaskData | null> {
    const client = this.redisService.getClient();
    const result = await client.lpop(this.queueKey);
    return result ? JSON.parse(result) : null;
  }

  async getQueueLength(): Promise<number> {
    const client = this.redisService.getClient();
    return client.llen(this.queueKey);
  }

  private startConsumer(): void {
    this.consumerInterval = setInterval(async () => {
      try {
        const task = await this.getTask();
        if (task && this.taskHandler) {
          await this.taskHandler(task);
        }
      } catch {
      }
    }, 1000);
  }

  async getTaskStatus(documentId: string): Promise<any> {
    const client = this.redisService.getClient();
    const status = await client.get(`knowledge:task:status:${documentId}`);
    return status ? JSON.parse(status) : null;
  }

  async updateTaskStatus(documentId: string, status: string, progress: number, step: string, message?: string): Promise<void> {
    const client = this.redisService.getClient();
    const statusData = {
      documentId,
      status,
      progress,
      step,
      message,
      updatedAt: new Date().toISOString(),
    };
    await client.set(`knowledge:task:status:${documentId}`, JSON.stringify(statusData));
  }
}
