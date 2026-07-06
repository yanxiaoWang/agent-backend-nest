import { Module } from '@nestjs/common';
import { WorkflowController } from './workflow.controller.js';
import { WorkflowService } from './workflow.service.js';
import { SkillService } from './skill.service.js';
import { PlanValidator } from './plan-validator.js';
import { ReActPlanner } from './react-planner.js';
import { PrismaService, LangChainService, ConfigService } from '@agent/core';

@Module({
  controllers: [WorkflowController],
  providers: [WorkflowService, SkillService, PlanValidator, ReActPlanner, PrismaService, LangChainService, ConfigService],
  exports: [WorkflowService, SkillService, PlanValidator, ReActPlanner],
})
export class WorkflowModule {}
