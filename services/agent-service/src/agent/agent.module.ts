import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller.js';
import { AgentService } from './agent.service.js';
import { ConfigModule, PrismaService, RedisService, LangChainService } from '@agent/core';
import { WorkflowModule } from '../workflow/workflow.module.js';

@Module({
  imports: [ConfigModule, WorkflowModule],
  controllers: [AgentController],
  providers: [AgentService, PrismaService, RedisService, LangChainService],
  exports: [AgentService],
})
export class AgentModule {}
