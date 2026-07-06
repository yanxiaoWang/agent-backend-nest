import { Module } from '@nestjs/common';
import { PromptController } from './prompt.controller.js';
import { PromptService } from './prompt.service.js';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';

@Module({
  imports: [ConfigModule],
  controllers: [PromptController],
  providers: [PromptService, PrismaService, RedisService],
  exports: [PromptService],
})
export class PromptModule {}
