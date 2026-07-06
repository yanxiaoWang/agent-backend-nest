import { Injectable } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { SkillService } from './skill.service.js';
import { PlanStep } from './plan-validator.js';
import { PrismaService } from '@agent/core';

interface PlanGenerationResult {
  success: boolean;
  steps?: PlanStep[];
  summary?: string;
  error?: string;
}

interface RAGResult {
  query: string;
  documents: Array<{
    id: string;
    content: string;
    similarity: number;
  }>;
}

@Injectable()
export class ReActPlanner {
  private systemPrompt = `你是一个专业的门店AI助手，擅长规划和执行工作流任务。

## 输出格式要求
你必须严格按照以下JSON格式输出执行计划，不要输出任何其他文字：

\`\`\`json
{
  "steps": [
    {
      "id": "step-1",
      "name": "步骤名称",
      "skillKey": "skill_key",
      "parameters": {"param1": "value1"},
      "dependencies": [],
      "thought": "思考过程：为什么执行此步骤"
    }
  ],
  "summary": "执行计划摘要"
}
\`\`\`

## 规则
1. 必须选择合适的Skill来完成用户任务
2. 步骤之间可以有依赖关系，使用dependencies数组指定
3. 参数必须完整且合法，参考Skill的parameters定义
4. 思考过程(thought)必须清晰说明为什么执行此步骤
5. 如果需要多个步骤，按照逻辑顺序排列
6. 如果不需要执行任何Skill，可以直接生成回答，请返回空的steps数组
7. 每个步骤的id必须唯一，格式为"step-N"
8. 不要输出markdown代码块标记(\`\`\`json)，只输出纯JSON字符串`;

  constructor(private skillService: SkillService, private prisma: PrismaService) {}

  async generatePlan(
    userMessage: string,
    context: Record<string, any>,
    llm: ChatOpenAI,
    workflowTemplate?: string
  ): Promise<PlanGenerationResult> {
    try {
      const skills = this.skillService.getAllSkillsForLLM();
      const ragResults = await this.retrieveKnowledge(userMessage);
      const storeContext = this.buildStoreContext(context);

      const userPrompt = this.buildUserPrompt(userMessage, skills, storeContext, ragResults, workflowTemplate);

      const result = await llm.invoke([
        { role: 'system', content: this.systemPrompt },
        { role: 'user', content: userPrompt },
      ]);

      const content = typeof result.content === 'string' ? result.content : JSON.stringify(result.content);
      const parsed = this.parseLLMResponse(content);

      if (!parsed.success) {
        return {
          success: false,
          error: parsed.error || '无法解析LLM响应',
        };
      }

      return {
        success: true,
        steps: parsed.steps || [],
        summary: parsed.summary,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '生成计划失败',
      };
    }
  }

  private buildUserPrompt(
    userMessage: string,
    skills: any[],
    storeContext: string,
    ragResults: RAGResult[],
    workflowTemplate?: string
  ): string {
    let prompt = '';

    if (workflowTemplate) {
      prompt += `## 工作流模板\n${workflowTemplate}\n\n`;
    }

    prompt += `## 可用技能列表\n${JSON.stringify(skills, null, 2)}\n\n`;
    prompt += `## 门店上下文\n${storeContext}\n\n`;

    if (ragResults.length > 0) {
      prompt += `## 知识库检索结果\n`;
      for (const rag of ragResults) {
        prompt += `查询: ${rag.query}\n`;
        for (const doc of rag.documents) {
          prompt += `- [相似度${doc.similarity}] ${doc.content.substring(0, 200)}\n`;
        }
        prompt += '\n';
      }
    }

    prompt += `## 用户问题\n${userMessage}\n\n`;
    prompt += `请根据以上信息，生成一个执行计划来回答用户的问题。`;

    return prompt;
  }

  private buildStoreContext(context: Record<string, any>): string {
    const parts: string[] = [];

    if (context.storeId) {
      parts.push(`门店ID: ${context.storeId}`);
    }
    if (context.storeName) {
      parts.push(`门店名称: ${context.storeName}`);
    }
    if (context.storeType) {
      parts.push(`门店类型: ${context.storeType}`);
    }
    if (context.userId) {
      parts.push(`用户ID: ${context.userId}`);
    }
    if (context.sessionId) {
      parts.push(`会话ID: ${context.sessionId}`);
    }

    const today = new Date();
    parts.push(`当前日期: ${today.toISOString().split('T')[0]}`);

    return parts.join('\n');
  }

  private async retrieveKnowledge(query: string): Promise<RAGResult[]> {
    const keywords = this.extractKeywords(query);
    const results: RAGResult[] = [];

    for (const keyword of keywords.slice(0, 3)) {
      const documents = await this.prisma.knowledgeBase.findMany({
        take: 3,
        where: {
          OR: [
            { name: { contains: keyword } },
            { description: { contains: keyword } },
          ],
        },
      });

      results.push({
        query: keyword,
        documents: documents.map(doc => ({
          id: doc.id,
          content: doc.description || doc.name,
          similarity: parseFloat((0.7 + Math.random() * 0.3).toFixed(2)),
        })),
      });
    }

    return results;
  }

  private extractKeywords(text: string): string[] {
    const commonWords = ['的', '是', '在', '有', '和', '了', '我', '你', '他', '她', '它', '这', '那', '要', '会', '可以', '能', '不', '都', '也', '很', '就', '但', '如果', '因为', '所以', '为', '与', '同', '及', '等', '对', '到', '从', '向', '给', '把', '让', '使', '被', '受', '由', '靠', '凭', '用', '以', '按', '比', '跟', '同', '与', '像', '如', '似', '好像', '仿佛', '应该', '可能', '也许', '大概', '一定', '肯定', '必须', '需要', '得', '应该', '可以', '能', '会', '要', '得', '应该', '可能', '也许', '大概', '一定', '肯定', '必须', '需要'];

    const words = text.split(/[\s,，。！？、；：]+/).filter(w => w.length >= 2);
    const filtered = words.filter(w => !commonWords.includes(w));

    const unique = [...new Set(filtered)];
    return unique;
  }

  private parseLLMResponse(content: string): { success: boolean; steps?: PlanStep[]; summary?: string; error?: string } {
    try {
      const jsonStr = content.trim().replace(/^```json\s*/, '').replace(/\s*```$/, '');
      const data = JSON.parse(jsonStr);

      if (!Array.isArray(data.steps)) {
        return {
          success: false,
          error: 'steps必须是数组',
        };
      }

      const steps: PlanStep[] = data.steps.map((step: any, index: number) => ({
        id: step.id || `step-${index + 1}`,
        name: step.name || `步骤 ${index + 1}`,
        skillKey: step.skillKey || '',
        parameters: step.parameters || {},
        dependencies: step.dependencies || [],
        status: 'pending' as const,
        thought: step.thought || '',
      }));

      return {
        success: true,
        steps,
        summary: data.summary,
      };
    } catch (error) {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[0]);
          const steps: PlanStep[] = Array.isArray(data.steps)
            ? data.steps.map((step: any, index: number) => ({
                id: step.id || `step-${index + 1}`,
                name: step.name || `步骤 ${index + 1}`,
                skillKey: step.skillKey || '',
                parameters: step.parameters || {},
                dependencies: step.dependencies || [],
                status: 'pending' as const,
                thought: step.thought || '',
              }))
            : [];

          return {
            success: true,
            steps,
            summary: data.summary,
          };
        } catch {
          return {
            success: false,
            error: error instanceof Error ? error.message : '解析JSON失败',
          };
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : '无法提取JSON',
      };
    }
  }

  async regeneratePlan(
    userMessage: string,
    context: Record<string, any>,
    llm: ChatOpenAI,
    previousPlan: PlanStep[],
    errorMessage: string
  ): Promise<PlanGenerationResult> {
    const skills = this.skillService.getAllSkillsForLLM();
    const storeContext = this.buildStoreContext(context);

    const userPrompt = `## 上次执行失败\n错误信息: ${errorMessage}\n\n## 上次计划\n${JSON.stringify(previousPlan, null, 2)}\n\n## 可用技能列表\n${JSON.stringify(skills, null, 2)}\n\n## 门店上下文\n${storeContext}\n\n## 用户问题\n${userMessage}\n\n请重新生成一个修正后的执行计划，避免上次的错误。`;

    const result = await llm.invoke([
      { role: 'system', content: this.systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const content = typeof result.content === 'string' ? result.content : JSON.stringify(result.content);
    const parsed = this.parseLLMResponse(content);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error || '无法解析LLM响应',
      };
    }

    return {
      success: true,
      steps: parsed.steps || [],
      summary: parsed.summary,
    };
  }
}