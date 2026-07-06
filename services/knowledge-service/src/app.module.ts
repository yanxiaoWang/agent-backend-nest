import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ElasticsearchModule } from '@nestjs/elasticsearch';
import { PromptModule } from './prompt/prompt.module.js';
import { SkillModule } from './skill/skill.module.js';
import { KnowledgeModule } from './knowledge/knowledge.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    ElasticsearchModule.registerAsync({
      useFactory: () => ({
        node: process.env.ES_URL || 'http://localhost:9200',
      }),
    }),
    PromptModule,
    SkillModule,
    KnowledgeModule,
  ],
  providers: [PrismaService, RedisService],
})
export class AppModule {}
