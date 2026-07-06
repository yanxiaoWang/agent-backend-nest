import { Module } from '@nestjs/common';
import { KnowledgeController } from './knowledge.controller.js';
import { KnowledgeService } from './knowledge.service.js';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';
import { DocumentParserService } from './document-parser.service.js';
import { MinioService } from './minio.service.js';
import { TaskQueueService } from './task-queue.service.js';
import { DocumentSplitterService } from './document-splitter.service.js';
import { ElasticsearchService } from './elasticsearch.service.js';
import { Neo4jService } from './neo4j.service.js';
import { MulterModule } from '@nestjs/platform-express';

@Module({
  imports: [
    ConfigModule,
    MulterModule.register({
      preservePath: true,
    }),
  ],
  controllers: [KnowledgeController],
  providers: [
    KnowledgeService,
    PrismaService,
    RedisService,
    DocumentParserService,
    MinioService,
    TaskQueueService,
    DocumentSplitterService,
    ElasticsearchService,
    Neo4jService,
  ],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
