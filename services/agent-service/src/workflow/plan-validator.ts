import { Injectable } from '@nestjs/common';
import { SkillService } from './skill.service.js';

export interface PlanStep {
  id: string;
  name: string;
  skillKey: string;
  parameters: Record<string, any>;
  dependencies: string[];
  status?: 'pending' | 'executing' | 'completed' | 'failed';
  result?: any;
  thought?: string;
  observation?: string;
}

export interface ValidationError {
  stepId: string;
  stepName: string;
  field: string;
  message: string;
  type: 'skill_not_found' | 'missing_parameter' | 'invalid_parameter' | 'invalid_dependency' | 'circular_dependency' | 'logic_error';
}

@Injectable()
export class PlanValidator {
  constructor(private skillService: SkillService) {}

  validatePlan(steps: PlanStep[]): { valid: boolean; errors: ValidationError[] } {
    const errors: ValidationError[] = [];

    if (!steps || steps.length === 0) {
      return {
        valid: false,
        errors: [{
          stepId: 'plan',
          stepName: '计划',
          field: 'steps',
          message: '计划步骤不能为空',
          type: 'logic_error',
        }],
      };
    }

    if (steps.length > 50) {
      errors.push({
        stepId: 'plan',
        stepName: '计划',
        field: 'steps',
        message: '计划步骤数量不能超过50个',
        type: 'logic_error',
      });
    }

    const stepIds = new Set<string>();
    for (const step of steps) {
      if (!step.id) {
        errors.push({
          stepId: step.id || 'unknown',
          stepName: step.name || '未知步骤',
          field: 'id',
          message: '步骤ID不能为空',
          type: 'logic_error',
        });
      } else if (stepIds.has(step.id)) {
        errors.push({
          stepId: step.id,
          stepName: step.name || step.id,
          field: 'id',
          message: '步骤ID重复',
          type: 'logic_error',
        });
      } else {
        stepIds.add(step.id);
      }

      if (!step.name) {
        errors.push({
          stepId: step.id || 'unknown',
          stepName: step.id || '未知步骤',
          field: 'name',
          message: '步骤名称不能为空',
          type: 'logic_error',
        });
      }

      if (!step.skillKey) {
        errors.push({
          stepId: step.id || 'unknown',
          stepName: step.name || '未知步骤',
          field: 'skillKey',
          message: '技能Key不能为空',
          type: 'skill_not_found',
        });
      } else if (!this.skillService.hasSkill(step.skillKey)) {
        errors.push({
          stepId: step.id,
          stepName: step.name,
          field: 'skillKey',
          message: `技能不存在: ${step.skillKey}`,
          type: 'skill_not_found',
        });
      } else {
        const paramErrors = this.validateStepParameters(step);
        errors.push(...paramErrors);
      }

      if (step.dependencies) {
        for (const dep of step.dependencies) {
          if (!stepIds.has(dep)) {
            errors.push({
              stepId: step.id,
              stepName: step.name,
              field: 'dependencies',
              message: `依赖的步骤不存在: ${dep}`,
              type: 'invalid_dependency',
            });
          }
          if (dep === step.id) {
            errors.push({
              stepId: step.id,
              stepName: step.name,
              field: 'dependencies',
              message: '步骤不能依赖自己',
              type: 'circular_dependency',
            });
          }
        }
      }
    }

    const circularError = this.detectCircularDependency(steps);
    if (circularError) {
      errors.push(circularError);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private validateStepParameters(step: PlanStep): ValidationError[] {
    const errors: ValidationError[] = [];
    const skill = this.skillService.getSkill(step.skillKey);

    if (!skill) {
      return errors;
    }

    for (const param of skill.parameters) {
      if (param.required && (step.parameters[param.name] === undefined || step.parameters[param.name] === null)) {
        errors.push({
          stepId: step.id,
          stepName: step.name,
          field: `parameters.${param.name}`,
          message: `缺少必需参数: ${param.name}`,
          type: 'missing_parameter',
        });
      }

      if (step.parameters[param.name] !== undefined) {
        const isValid = this.validateParameterType(step.parameters[param.name], param.type);
        if (!isValid) {
          errors.push({
            stepId: step.id,
            stepName: step.name,
            field: `parameters.${param.name}`,
            message: `参数类型错误，期望 ${param.type}，实际 ${typeof step.parameters[param.name]}`,
            type: 'invalid_parameter',
          });
        }
      }
    }

    const unknownParams = Object.keys(step.parameters || {}).filter(
      key => !skill.parameters.some(p => p.name === key)
    );
    for (const param of unknownParams) {
      errors.push({
        stepId: step.id,
        stepName: step.name,
        field: `parameters.${param}`,
        message: `未知参数: ${param}`,
        type: 'invalid_parameter',
      });
    }

    return errors;
  }

  private validateParameterType(value: any, expectedType: string): boolean {
    switch (expectedType) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number' || !isNaN(parseFloat(value));
      case 'boolean':
        return typeof value === 'boolean' || ['true', 'false', '1', '0'].includes(String(value).toLowerCase());
      case 'object':
        return typeof value === 'object' || typeof value === 'string';
      default:
        return true;
    }
  }

  private detectCircularDependency(steps: PlanStep[]): ValidationError | null {
    const adjacencyList = new Map<string, string[]>();
    const stepMap = new Map<string, PlanStep>();

    for (const step of steps) {
      adjacencyList.set(step.id, step.dependencies || []);
      stepMap.set(step.id, step);
    }

    const visited = new Set<string>();
    const recStack = new Set<string>();

    const dfs = (node: string): boolean => {
      if (!visited.has(node)) {
        visited.add(node);
        recStack.add(node);

        const neighbors = adjacencyList.get(node) || [];
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor) && dfs(neighbor)) {
            return true;
          } else if (recStack.has(neighbor)) {
            return true;
          }
        }
      }

      recStack.delete(node);
      return false;
    };

    for (const step of steps) {
      if (dfs(step.id)) {
        return {
          stepId: step.id,
          stepName: step.name,
          field: 'dependencies',
          message: '检测到循环依赖',
          type: 'circular_dependency',
        };
      }
    }

    return null;
  }

  getExecutionOrder(steps: PlanStep[]): PlanStep[] {
    const inDegree = new Map<string, number>();
    const adjacencyList = new Map<string, string[]>();
    const stepMap = new Map<string, PlanStep>();

    for (const step of steps) {
      inDegree.set(step.id, (step.dependencies || []).length);
      adjacencyList.set(step.id, []);
      stepMap.set(step.id, step);
    }

    for (const step of steps) {
      for (const dep of step.dependencies || []) {
        const deps = adjacencyList.get(dep) || [];
        deps.push(step.id);
        adjacencyList.set(dep, deps);
      }
    }

    const queue: string[] = [];
    for (const [id, degree] of inDegree.entries()) {
      if (degree === 0) {
        queue.push(id);
      }
    }

    const result: PlanStep[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      result.push(stepMap.get(current)!);

      const neighbors = adjacencyList.get(current) || [];
      for (const neighbor of neighbors) {
        const degree = inDegree.get(neighbor)! - 1;
        inDegree.set(neighbor, degree);
        if (degree === 0) {
          queue.push(neighbor);
        }
      }
    }

    if (result.length !== steps.length) {
      throw new Error('检测到循环依赖，无法确定执行顺序');
    }

    return result;
  }
}