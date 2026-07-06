import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { QuickAction, ActionType } from '@prisma/client';
import { WorkflowService } from '../workflow/workflow.service.js';

export interface CreateQuickActionDto {
  name: string;
  key: string;
  label: string;
  icon: string;
  color: string;
  actionType: ActionType;
  message?: string;
  skillKey?: string;
  workflowKey?: string;
  parameters?: Record<string, any>;
  sortOrder?: number;
  isActive?: boolean;
  storeId?: string;
}

export interface UpdateQuickActionDto {
  name?: string;
  key?: string;
  label?: string;
  icon?: string;
  color?: string;
  actionType?: ActionType;
  message?: string;
  skillKey?: string;
  workflowKey?: string;
  parameters?: Record<string, any>;
  sortOrder?: number;
  isActive?: boolean;
}

@Injectable()
export class QuickActionService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private workflowService: WorkflowService,
  ) {}

  async create(dto: CreateQuickActionDto): Promise<QuickAction> {
    const existing = await this.prisma.quickAction.findFirst({
      where: { key: dto.key, storeId: dto.storeId },
    });

    if (existing) {
      throw new BusinessException('QuickAction key already exists for this store');
    }

    const action = await this.prisma.quickAction.create({
      data: dto,
    });

    await this.cacheAction(action);
    return action;
  }

  async findOne(id: string): Promise<QuickAction> {
    const cached = await this.getCachedAction(id);
    if (cached) return cached;

    const action = await this.prisma.quickAction.findUnique({
      where: { id },
    });

    if (!action) {
      throw new NotFoundException('QuickAction not found');
    }

    await this.cacheAction(action);
    return action;
  }

  async findByKey(key: string): Promise<QuickAction> {
    const cached = await this.getCachedActionByKey(key);
    if (cached) return cached;

    const action = await this.prisma.quickAction.findUnique({
      where: { key },
    });

    if (!action) {
      throw new NotFoundException('QuickAction not found');
    }

    await this.cacheAction(action);
    return action;
  }

  async findByStore(storeId: string): Promise<QuickAction[]> {
    const globalActions = await this.prisma.quickAction.findMany({
      where: { storeId: null, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const storeActions = await this.prisma.quickAction.findMany({
      where: { storeId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const mergedActions = [...globalActions];
    
    for (const action of storeActions) {
      const index = mergedActions.findIndex(a => a.key === action.key);
      if (index >= 0) {
        mergedActions[index] = action;
      } else {
        mergedActions.push(action);
      }
    }

    mergedActions.sort((a, b) => a.sortOrder - b.sortOrder);
    return mergedActions;
  }

  async findAll(page: number, pageSize: number, storeId?: string) {
    const skip = (page - 1) * pageSize;
    const where = storeId ? { storeId } : {};

    const [actions, total] = await Promise.all([
      this.prisma.quickAction.findMany({
        skip,
        take: pageSize,
        where,
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.quickAction.count({ where }),
    ]);

    return {
      data: actions,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async update(id: string, dto: UpdateQuickActionDto): Promise<QuickAction> {
    const action = await this.prisma.quickAction.findUnique({ where: { id } });

    if (!action) {
      throw new NotFoundException('QuickAction not found');
    }

    if (dto.key && dto.key !== action.key) {
      const existing = await this.prisma.quickAction.findUnique({
        where: { key: dto.key },
      });

      if (existing) {
        throw new BusinessException('QuickAction key already exists');
      }
    }

    const updated = await this.prisma.quickAction.update({
      where: { id },
      data: dto,
    });

    await this.cacheAction(updated);
    
    if (action.storeId) {
      await this.redis.del(`quickActions:store:${action.storeId}`);
    }
    await this.redis.del(`quickActions:store:*`);

    return updated;
  }

  async delete(id: string): Promise<void> {
    const action = await this.prisma.quickAction.findUnique({ where: { id } });

    if (!action) {
      throw new NotFoundException('QuickAction not found');
    }

    await this.prisma.quickAction.delete({ where: { id } });
    await this.redis.del(`quickAction:${id}`);
    await this.redis.del(`quickAction:key:${action.key}`);
    
    if (action.storeId) {
      await this.redis.del(`quickActions:store:${action.storeId}`);
    }
    await this.redis.del(`quickActions:store:*`);
  }

  async execute(actionKey: string, storeId?: string, input?: Record<string, any>): Promise<any> {
    const action = await this.findByKey(actionKey);
    if (!action.isActive) {
      throw new BusinessException('QuickAction is not active');
    }

    switch (action.actionType) {
      case 'MESSAGE':
        return {
          type: 'message',
          content: action.message || '',
        };

      case 'SKILL':
        if (!action.skillKey) {
          throw new BusinessException('Skill key is not configured');
        }
        const skill = await this.prisma.skill.findUnique({
          where: { key: action.skillKey },
        });
        if (!skill || !skill.isActive) {
          throw new NotFoundException('Skill not found or not active');
        }
        return {
          type: 'skill',
          skillKey: action.skillKey,
          config: skill.config as Record<string, any>,
          parameters: action.parameters || {},
        };

      case 'WORKFLOW':
        if (!action.workflowKey) {
          throw new BusinessException('Workflow key is not configured');
        }
        const workflow = await this.prisma.agentWorkflow.findUnique({
          where: { key: action.workflowKey },
        });
        if (!workflow || !workflow.isActive) {
          throw new NotFoundException('Workflow not found or not active');
        }
        
        const workflowInput = {
          ...(action.parameters as Record<string, any> || {}),
          ...(input || {}),
          storeId: storeId,
        };
        
        const planResult = await this.workflowService.execute({
          workflowKey: action.workflowKey,
          input: workflowInput,
        });
        
        const steps = JSON.parse(planResult.steps as string);
        const analysisStep = steps.find((s: any) => s.type === 'analysis' && s.result);
        
        return {
          type: 'workflow',
          workflowKey: action.workflowKey,
          planId: planResult.id,
          planStatus: planResult.status,
          storePerformance: analysisStep?.result?.storePerformance || null,
          analysisContent: analysisStep?.result?.analysisContent || null,
          parameters: workflowInput,
        };

      default:
        throw new BusinessException('Unknown action type');
    }
  }

  private async cacheAction(action: QuickAction): Promise<void> {
    const data = JSON.stringify(action);
    await this.redis.set(`quickAction:${action.id}`, data, 3600);
    await this.redis.set(`quickAction:key:${action.key}`, data, 3600);
  }

  private async getCachedAction(id: string): Promise<QuickAction | null> {
    const data = await this.redis.get(`quickAction:${id}`);
    return data ? JSON.parse(data) : null;
  }

  private async getCachedActionByKey(key: string): Promise<QuickAction | null> {
    const data = await this.redis.get(`quickAction:key:${key}`);
    return data ? JSON.parse(data) : null;
  }
}
