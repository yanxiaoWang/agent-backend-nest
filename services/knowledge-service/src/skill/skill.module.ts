import { Module } from '@nestjs/common';
import { SkillController } from './skill.controller.js';
import { SkillService } from './skill.service.js';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';

@Module({
  imports: [ConfigModule],
  controllers: [SkillController],
  providers: [SkillService, PrismaService, RedisService],
  exports: [SkillService],
})
export class SkillModule {}
