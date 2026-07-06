import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService, LangChainService } from '@agent/core';
import { QuickActionService } from './quick-action.service.js';
import { QuickActionController } from './quick-action.controller.js';
import { WorkflowModule } from '../workflow/workflow.module.js';
import { WorkflowService } from '../workflow/workflow.service.js';

@Module({
  imports: [ConfigModule, WorkflowModule],
  providers: [QuickActionService, PrismaService, RedisService, LangChainService, WorkflowService],
  controllers: [QuickActionController],
  exports: [QuickActionService],
})
export class QuickActionModule {}
