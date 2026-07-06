import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService, LangChainService } from '@agent/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AgentModule } from './agent/agent.module.js';
import { WorkflowModule } from './workflow/workflow.module.js';
import { QuickActionModule } from './quick-action/quick-action.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    AgentModule,
    WorkflowModule,
    QuickActionModule,
  ],
  providers: [PrismaService, RedisService, LangChainService],
})
export class AppModule {}
