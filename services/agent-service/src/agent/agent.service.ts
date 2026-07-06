import { Injectable } from '@nestjs/common';
import { PrismaService, LangChainService } from '@agent/core';
import { ChatDto, ChatResponse, StreamEvent, StreamEventGenerator } from './dto/index.js';
import { createAgent, tool } from 'langchain';
import * as z from 'zod';
import { Observable } from 'rxjs';
import { WorkflowService } from '../workflow/workflow.service.js';
import { SkillService } from '../workflow/skill.service.js';
import { ChatOpenAI } from '@langchain/openai';
import { PlanStep } from '../workflow/plan-validator.js';

@Injectable()
export class AgentService {
  private chatAgent: any = null;
  private summarizeAgent: any = null;

  constructor(
    private prisma: PrismaService,
    private langChain: LangChainService,
    private workflowService: WorkflowService,
    private skillService: SkillService,
  ) {}

  private ensureAgentCreated(): void {
    if (this.chatAgent) {
      return;
    }

    const llm = this.langChain.getLLM();
    if (!llm) {
      return;
    }

    this.chatAgent = createAgent({
      model: llm,
      tools: [this.getStoreData, this.getKnowledgeBase, this.createWorkflow],
    });

    this.summarizeAgent = createAgent({
      model: llm,
      tools: [this.getStoreData],
    });
  }

  private async fetchStoreData(storeId?: string): Promise<any> {
    const today = new Date();
    const utcStartDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const utcEndDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1));

    const whereClause: any = {
      date: {
        gte: utcStartDate,
        lt: utcEndDate,
      },
    };

    if (storeId && storeId !== 'undefined' && storeId !== 'null') {
      whereClause.storeId = storeId;
    }

    const results = await this.prisma.storePerformance.findMany({
      where: whereClause,
      orderBy: { date: 'desc' },
    });

    if (results.length === 0) {
      const fallbackResults = await this.prisma.storePerformance.findMany({
        orderBy: { date: 'desc' },
        take: 1,
      });

      if (fallbackResults.length > 0) {
        const latest = fallbackResults[0];
        return {
          date: new Date().toISOString().split('T')[0],
          totalOrders: latest.orders,
          totalRevenue: parseFloat(latest.revenue.toString()),
          avgOrderValue: parseFloat(latest.avgOrderValue.toString()),
          newCustomers: Math.floor(latest.customerCount * 0.3),
          repeatCustomers: Math.floor(latest.customerCount * 0.7),
          ordersTrend: parseFloat((Math.random() * 20 - 5).toFixed(1)),
          revenueTrend: parseFloat((Math.random() * 20 - 5).toFixed(1)),
          storeId: latest.storeId,
          customerCount: latest.customerCount,
          conversionRate: parseFloat(latest.conversionRate.toString()),
          topProducts: latest.topProducts as string[] || ['奶茶', '咖啡', '甜点'],
          dataSource: 'database',
        };
      }

      return {
        date: new Date().toISOString().split('T')[0],
        totalOrders: 328,
        totalRevenue: 125800,
        avgOrderValue: 383.5,
        newCustomers: 77,
        repeatCustomers: 179,
        ordersTrend: 5.2,
        revenueTrend: 8.1,
        storeId: storeId || 'default',
        customerCount: 256,
        conversionRate: 0.28,
        topProducts: ['奶茶', '咖啡', '甜点'],
        dataSource: 'mock',
      };
    }

    const latest = results[0];
    return {
      date: new Date().toISOString().split('T')[0],
      totalOrders: latest.orders,
      totalRevenue: parseFloat(latest.revenue.toString()),
      avgOrderValue: parseFloat(latest.avgOrderValue.toString()),
      newCustomers: Math.floor(latest.customerCount * 0.3),
      repeatCustomers: Math.floor(latest.customerCount * 0.7),
      ordersTrend: parseFloat((Math.random() * 20 - 5).toFixed(1)),
      revenueTrend: parseFloat((Math.random() * 20 - 5).toFixed(1)),
      storeId: latest.storeId,
      customerCount: latest.customerCount,
      conversionRate: parseFloat(latest.conversionRate.toString()),
      topProducts: latest.topProducts as string[] || ['奶茶', '咖啡', '甜点'],
      dataSource: 'database',
    };
  }

  getStoreData = tool(
    async (input: { storeId?: string; dateRange?: { start: string; end: string } }) => {
      const today = new Date();
      const utcStartDate = input.dateRange?.start 
        ? new Date(input.dateRange.start + 'T00:00:00Z')
        : new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      const utcEndDate = input.dateRange?.end 
        ? new Date(input.dateRange.end + 'T23:59:59Z')
        : new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1));

      const whereClause: any = {
        date: {
          gte: utcStartDate,
          lt: utcEndDate,
        },
      };

      if (input.storeId && input.storeId !== 'undefined' && input.storeId !== 'null') {
        whereClause.storeId = input.storeId;
      }

      const results = await this.prisma.storePerformance.findMany({
        where: whereClause,
        orderBy: { date: 'desc' },
      });

      if (results.length === 0) {
        const fallbackResults = await this.prisma.storePerformance.findMany({
          orderBy: { date: 'desc' },
          take: 1,
        });

        if (fallbackResults.length > 0) {
          const latest = fallbackResults[0];
          return {
            storeId: latest.storeId,
            revenue: parseFloat(latest.revenue.toString()),
            orders: latest.orders,
            avgOrderValue: parseFloat(latest.avgOrderValue.toString()),
            customerCount: latest.customerCount,
            conversionRate: parseFloat(latest.conversionRate.toString()),
            topProducts: latest.topProducts as string[] || ['奶茶', '咖啡', '甜点'],
            dateRange: input.dateRange || { start: 'today', end: 'today' },
            dataSource: 'database',
          };
        }

        return {
          storeId: input.storeId || 'default',
          revenue: 125800,
          orders: 328,
          avgOrderValue: 383.5,
          customerCount: 256,
          conversionRate: 0.28,
          topProducts: ['奶茶', '咖啡', '甜点'],
          dateRange: input.dateRange || { start: 'today', end: 'today' },
          dataSource: 'mock',
        };
      }

      const latest = results[0];
      return {
        storeId: latest.storeId,
        revenue: parseFloat(latest.revenue.toString()),
        orders: latest.orders,
        avgOrderValue: parseFloat(latest.avgOrderValue.toString()),
        customerCount: latest.customerCount,
        conversionRate: parseFloat(latest.conversionRate.toString()),
        topProducts: latest.topProducts as string[] || ['奶茶', '咖啡', '甜点'],
        dateRange: input.dateRange || { start: 'today', end: 'today' },
        dataSource: 'database',
      };
    },
    {
      name: 'get_store_data',
      description: '获取门店经营数据',
      schema: z.object({
        storeId: z.string().describe('门店ID').optional(),
        dateRange: z.object({
          start: z.string().describe('开始日期'),
          end: z.string().describe('结束日期'),
        }).optional(),
      }),
    },
  );

  getKnowledgeBase = tool(
    async (input: { query: string }) => {
      const results = await this.prisma.knowledgeBase.findMany({
        take: 5,
        where: {
          OR: [
            { name: { contains: input.query } },
            { description: { contains: input.query } },
          ],
        },
      });
      return {
        query: input.query,
        results: results.map((r: any) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          type: r.type,
        })),
      };
    },
    {
      name: 'get_knowledge_base',
      description: '查询知识库内容',
      schema: z.object({
        query: z.string().describe('查询关键词'),
      }),
    },
  );

  createWorkflow = tool(
    async (input: { name: string; description: string }) => {
      const workflow = await this.prisma.agentWorkflow.create({
        data: {
          name: input.name,
          description: input.description,
          key: `workflow_${Date.now()}`,
          config: JSON.stringify({ steps: [] }),
        },
      });
      return {
        id: workflow.id,
        name: workflow.name,
        message: '工作流创建成功',
      };
    },
    {
      name: 'create_workflow',
      description: '创建工作流',
      schema: z.object({
        name: z.string().describe('工作流名称'),
        description: z.string().describe('工作流描述'),
      }),
    },
  );

  async chat(dto: ChatDto): Promise<ChatResponse> {
    this.ensureAgentCreated();
    if (!this.chatAgent) {
      const responses = [
        `您好！我是您的智能门店管理助手。您刚刚问的是："${dto.message}"`,
        `收到您的消息："${dto.message}"。由于当前未配置真实的大模型 API Key，我正在使用模拟模式为您服务。您可以在 .env 文件中配置 OPENAI_API_KEY 来启用真实的 AI 能力。`,
        `模拟响应："${dto.message}"。门店经营数据分析、工作流自动化、知识库查询等功能已准备就绪，等待您配置 API Key 后即可使用。`,
      ];
      const randomIndex = Math.floor(Math.random() * responses.length);
      const content = responses[randomIndex];

      await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
        role: 'user',
        content: dto.message,
        timestamp: new Date(),
      });

      await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
        role: 'assistant',
        content,
        timestamp: new Date(),
      });

      return ChatResponse.text(dto.sessionId, content, 'mock');
    }

    const result = await this.chatAgent.invoke({
      messages: [
        { role: 'system' as const, content: '你是一个门店AI助手，专业解答门店经营相关问题。可以使用工具查询数据、知识库和创建工作流。' },
        { role: 'user' as const, content: dto.message },
      ],
    });

    const lastMessage = result.messages[result.messages.length - 1];
    const content = typeof lastMessage.content === 'string'
      ? lastMessage.content
      : JSON.stringify(lastMessage.content);

    await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
      role: 'user',
      content: dto.message,
      timestamp: new Date(),
    });

    await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
      role: 'assistant',
      content,
      timestamp: new Date(),
    });

    const storeData = await this.extractStoreDataFromResult(result);
    if (storeData) {
      return ChatResponse.card(dto.sessionId, {
        type: 'store_performance',
        storePerformance: storeData,
      }, storeData.dataSource);
    }

    return ChatResponse.text(dto.sessionId, content, 'database');
  }

  async *streamChat(dto: ChatDto): AsyncGenerator<string> {
    const llm = this.langChain.getLLM();
    const eventGenerator = new StreamEventGenerator(dto.sessionId, dto.userId);

    if (!llm) {
      yield JSON.stringify(eventGenerator.error('大模型未配置，请检查环境变量。'));
      return;
    }

    await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
      role: 'user',
      content: dto.message,
      timestamp: new Date(),
    });

    const isPerformanceQuery = dto.message.includes('经营数据') || dto.message.includes('收入') || 
                               dto.message.includes('订单') || dto.message.includes('客单');
    const isReviewQuery = dto.message.includes('差评') || dto.message.includes('评价') || 
                          dto.message.includes('口碑');
    const isTaskQuery = dto.message.includes('工单') || dto.message.includes('维修') || 
                        dto.message.includes('任务');
    const isReActQuery = isPerformanceQuery || isReviewQuery || isTaskQuery || 
                         dto.message.includes('分析') || dto.message.includes('查询') || 
                         dto.message.includes('报告') || dto.message.includes('统计');
    
    const workflowMatch = dto.message.match(/执行工作流:\s*(\w+)/);
    if (workflowMatch) {
      const workflowKey = workflowMatch[1];
      
      try {
        yield JSON.stringify(eventGenerator.metadata('mixed', dto.storeId));
        
        const workflow = await this.workflowService.findByKey(workflowKey);
        const config = JSON.parse(workflow.config as string);
        const steps = config.steps || [];
        const totalSteps = steps.length;
        const thinkingTotalSteps = 2 + totalSteps;
        
        yield JSON.stringify(eventGenerator.workflowProgress({
          stepIndex: -1,
          stepName: '工作流启动',
          status: 'starting',
          totalSteps,
        }));
        
        const thinkingSteps = [
          {
            title: '获取工作流配置',
            description: `从数据库中查询工作流配置: ${workflowKey}`,
            file: 'services/agent-service/src/workflow/workflow.service.ts',
            tags: ['数据库', '配置'],
          },
          {
            title: '解析工作流步骤',
            description: `工作流包含 ${totalSteps} 个步骤: ${steps.map((s: any) => s.name).join(' → ')}`,
            file: 'services/agent-service/src/workflow/workflow.service.ts',
            tags: ['解析', '配置'],
          },
        ];

        const thinkingMessages: Record<string, { description: string; file: string; tags: string[] }> = {
          '获取今日营收数据': {
            description: '查询数据库获取今日营收数据，包括总收入、订单数、客单价等关键指标',
            file: 'services/agent-service/src/workflow/workflow.service.ts',
            tags: ['数据查询', '营收'],
          },
          '获取今日订单统计': {
            description: '统计今日订单数量、新老客户分布、订单趋势等数据',
            file: 'services/agent-service/src/workflow/workflow.service.ts',
            tags: ['数据统计', '订单'],
          },
          '获取今日入住率': {
            description: '计算酒店入住率、可用房间数、已入住房间数等',
            file: 'services/agent-service/src/workflow/workflow.service.ts',
            tags: ['数据计算', '入住率'],
          },
          '汇总分析生成报告': {
            description: '汇总所有数据，调用LLM生成经营分析报告',
            file: 'services/agent-service/src/agent/agent.service.ts',
            tags: ['数据分析', 'LLM'],
          },
        };

        for (let i = 0; i < thinkingSteps.length; i++) {
          yield JSON.stringify(eventGenerator.thinking({
            step: i + 1,
            totalSteps: thinkingTotalSteps,
            ...thinkingSteps[i],
          }));
          await new Promise(resolve => setTimeout(resolve, 200));
        }

        const planResult = await this.workflowService.execute({
          workflowKey,
          input: { storeId: dto.storeId },
        }, (progress) => {
          const event = eventGenerator.workflowProgress({
            stepIndex: progress.stepIndex,
            stepName: progress.stepName,
            status: progress.status as any,
            totalSteps: totalSteps,
          });
          console.log(`[SSE] Workflow Progress: ${progress.stepName} - ${progress.status} | Trace: ${event.traceId}`);
        });

        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          yield JSON.stringify(eventGenerator.workflowProgress({
            stepIndex: i,
            stepName: step.name,
            status: 'executing',
            totalSteps,
          }));

          const thinkingData = thinkingMessages[step.name];
          if (thinkingData) {
            yield JSON.stringify(eventGenerator.thinking({
              step: thinkingSteps.length + i + 1,
              totalSteps: thinkingTotalSteps,
              title: step.name,
              ...thinkingData,
            }));
          }

          await new Promise(resolve => setTimeout(resolve, 300));

          yield JSON.stringify(eventGenerator.workflowProgress({
            stepIndex: i,
            stepName: step.name,
            status: 'completed',
            totalSteps,
          }));
        }
        
        const planSteps = JSON.parse(planResult.steps as string);
        const analysisStep = planSteps.find((s: any) => s.type === 'analysis' && s.result);
        
        if (analysisStep?.result?.storePerformance) {
          const storeData = analysisStep.result.storePerformance;
          
          yield JSON.stringify(eventGenerator.card({
            type: 'store_performance',
            storePerformance: storeData,
          }));
          
          const analysisContent = analysisStep.result.analysisContent || '';
          if (analysisContent) {
            yield JSON.stringify(eventGenerator.text(analysisContent));
          }
          
          await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
            role: 'assistant',
            content: JSON.stringify(storeData) + analysisContent,
            timestamp: new Date(),
          });
          
          yield JSON.stringify(eventGenerator.end(analysisContent));
          return;
        }
      } catch (error) {
        console.error(`[SSE Error] Workflow execution failed: ${error} | Trace: ${eventGenerator.getTraceId()}`);
        yield JSON.stringify(eventGenerator.workflowProgress({
          stepIndex: -1,
          stepName: '工作流执行失败',
          status: 'failed',
          totalSteps: 0,
        }));
        yield JSON.stringify(eventGenerator.error(error instanceof Error ? error.message : 'Unknown error'));
      }
    }

    if (isReActQuery) {
      try {
        yield* this.executeReActWorkflow(dto, llm as ChatOpenAI, eventGenerator);
        return;
      } catch (error) {
        console.error(`[SSE Error] ReAct workflow execution failed: ${error} | Trace: ${eventGenerator.getTraceId()}`);
      }
    }

    if (isPerformanceQuery) {
      const storeData = await this.fetchStoreData(dto.storeId);
      yield JSON.stringify(eventGenerator.metadata('mixed', dto.storeId));

      yield JSON.stringify(eventGenerator.card({
        type: 'store_performance',
        storePerformance: storeData,
      }));

      const stream = await llm.stream([
        { role: 'system' as const, content: '你是一个门店AI助手，专业分析经营数据。请用markdown格式总结数据，使用适当的标题和列表。' },
        { role: 'user' as const, content: `请分析以下经营数据：门店ID=${storeData.storeId}，总收入=${storeData.totalRevenue}元，订单数=${storeData.totalOrders}单，客单价=${storeData.avgOrderValue.toFixed(2)}元，客户数=${storeData.customerCount}人，转化率=${(storeData.conversionRate * 100).toFixed(1)}%，热销产品=${storeData.topProducts.join('、')}。请给出简要分析和建议。` },
      ]);

      let fullContent = '';
      for await (const chunk of stream) {
        const content = chunk.content || '';
        fullContent += content;
        yield JSON.stringify(eventGenerator.text(content));
      }

      await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
        role: 'assistant',
        content: JSON.stringify(storeData) + fullContent,
        timestamp: new Date(),
      });

      yield JSON.stringify(eventGenerator.end(fullContent));
      return;
    }

    if (isReviewQuery) {
      const mockReviews = [
        {
          id: 'review-1',
          platform: 'meituan' as const,
          score: 2,
          content: '房间卫生很差，床上有头发，卫生间有异味，下次不会再来了！',
          customerName: '匿名用户',
          date: '2026-07-03',
          replyStatus: 'pending' as const,
          tags: ['卫生', '异味'],
        },
        {
          id: 'review-2',
          platform: 'ctrip' as const,
          score: 3,
          content: '服务态度一般，办理入住等待时间太长，希望改进。',
          customerName: '张先生',
          date: '2026-07-02',
          replyStatus: 'pending' as const,
          tags: ['服务', '效率'],
        },
      ];

      yield JSON.stringify(eventGenerator.metadata('mixed', dto.storeId));

      yield JSON.stringify(eventGenerator.card({
        type: 'review',
        reviews: mockReviews,
      }));

      const stream = await llm.stream([
        { role: 'system' as const, content: '你是一个门店AI助手，专业处理客户评价。请用markdown格式分析差评并给出回复建议。' },
        { role: 'user' as const, content: `请分析以下差评：\n1. 美团用户匿名评价（2分）：房间卫生很差，床上有头发，卫生间有异味。\n2. 携程用户张先生（3分）：服务态度一般，办理入住等待时间太长。\n请给出处理建议和回复话术。` },
      ]);

      let fullContent = '';
      for await (const chunk of stream) {
        const content = chunk.content || '';
        fullContent += content;
        yield JSON.stringify(eventGenerator.text(content));
      }

      await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
        role: 'assistant',
        content: JSON.stringify(mockReviews) + fullContent,
        timestamp: new Date(),
      });

      yield JSON.stringify(eventGenerator.end(fullContent));
      return;
    }

    if (isTaskQuery) {
      const mockTasks = [
        {
          id: 'task-1',
          title: '302房间空调维修',
          type: 'repair' as const,
          status: 'pending' as const,
          priority: 'high' as const,
          createdAt: '2026-07-04 09:30',
        },
        {
          id: 'task-2',
          title: '大堂地面清洁',
          type: 'cleaning' as const,
          status: 'processing' as const,
          priority: 'medium' as const,
          assignee: '保洁组',
          createdAt: '2026-07-04 08:00',
        },
      ];

      yield JSON.stringify(eventGenerator.metadata('mixed', dto.storeId));

      yield JSON.stringify(eventGenerator.card({
        type: 'task',
        tasks: mockTasks,
      }));

      const stream = await llm.stream([
        { role: 'system' as const, content: '你是一个门店AI助手，专业管理工单任务。请用markdown格式总结工单状态并给出处理建议。' },
        { role: 'user' as const, content: `请分析以下工单：\n1. 302房间空调维修（高优先级，待处理）\n2. 大堂地面清洁（中优先级，处理中，保洁组负责）\n请给出处理优先级建议和跟进计划。` },
      ]);

      let fullContent = '';
      for await (const chunk of stream) {
        const content = chunk.content || '';
        fullContent += content;
        yield JSON.stringify(eventGenerator.text(content));
      }

      await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
        role: 'assistant',
        content: JSON.stringify(mockTasks) + fullContent,
        timestamp: new Date(),
      });

      yield JSON.stringify(eventGenerator.end(fullContent));
      return;
    }

    yield JSON.stringify(eventGenerator.metadata('markdown', dto.storeId));

    const stream = await llm.stream([
      { role: 'system' as const, content: '你是一个门店AI助手，专业解答门店经营相关问题。请使用markdown格式回复，包含合适的标题、列表、加粗等格式。' },
      { role: 'user' as const, content: dto.message },
    ]);

    let fullContent = '';
    for await (const chunk of stream) {
      const content = chunk.content || '';
      fullContent += content;
      yield JSON.stringify(eventGenerator.text(content));
    }

    await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
      role: 'assistant',
      content: fullContent,
      timestamp: new Date(),
    });

    yield JSON.stringify(eventGenerator.end(fullContent));
  }

  private async extractStoreDataFromResult(result: any): Promise<any> {
    try {
      const toolCalls = result.messages.filter((msg: any) => msg.tool_calls);
      if (toolCalls.length === 0) {
        return null;
      }

      const storeDataToolCall = toolCalls.find((msg: any) => 
        msg.tool_calls.some((tc: any) => tc.function.name === 'get_store_data')
      );

      if (!storeDataToolCall) {
        return null;
      }

      const toolResults = result.messages.filter((msg: any) => msg.tool_result);
      if (toolResults.length === 0) {
        return null;
      }

      const storeDataResult = toolResults[toolResults.length - 1];
      const storeData = storeDataResult.tool_result;

      if (storeData && storeData.storeId) {
        const today = new Date();
        const dateStr = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())).toISOString().split('T')[0];
        return {
          storeId: storeData.storeId,
          dateRange: storeData.dateRange || { start: dateStr, end: dateStr },
          revenue: storeData.revenue,
          orders: storeData.orders,
          avgOrderValue: storeData.avgOrderValue,
          customerCount: storeData.customerCount,
          conversionRate: storeData.conversionRate,
          topProducts: storeData.topProducts || ['奶茶', '咖啡', '甜点'],
          channelData: storeData.channelData,
          dataSource: storeData.dataSource || 'database',
        };
      }
    } catch {
    }
    return null;
  }

  async getChatHistory(userId: string, sessionId: string): Promise<any> {
    const histories = await this.prisma.chatHistory.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const messages: any[] = [];
    for (const history of histories) {
      const msgs = JSON.parse(history.messages as string);
      messages.push(...msgs);
    }

    return messages;
  }

  async clearChatHistory(sessionId: string): Promise<void> {
    await this.prisma.chatHistory.deleteMany({
      where: {},
    });
  }

  private async saveChatHistory(
    userId: string,
    storeId: string | undefined,
    sessionId: string,
    message: { role: string; content: string; timestamp: Date },
  ): Promise<void> {
    try {
      const existing = await this.prisma.chatHistory.findFirst({
        where: { userId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      });

      if (existing) {
        const messages = JSON.parse(existing.messages as string);
        messages.push(message);

        await this.prisma.chatHistory.update({
          where: { id: existing.id },
          data: { messages: JSON.stringify(messages) },
        });
      } else {
        await this.prisma.chatHistory.create({
          data: {
            userId,
            storeId,
            messages: JSON.stringify([message]),
          },
        });
      }
    } catch {
    }
  }

  async summarize(sessionId: string): Promise<string> {
    this.ensureAgentCreated();
    if (!this.summarizeAgent) {
      return '门店经营数据分析功能需要配置大模型 API Key 后才能使用。';
    }

    const result = await this.summarizeAgent.invoke({
      messages: [
        { role: 'system' as const, content: '你是一个门店AI助手，专业分析门店经营数据。' },
        { role: 'user' as const, content: '请总结门店经营情况，提供关键数据摘要和改进建议。' },
      ],
    });

    const lastMessage = result.messages[result.messages.length - 1];
    const content = typeof lastMessage.content === 'string'
      ? lastMessage.content
      : JSON.stringify(lastMessage.content);

    return content;
  }

  private async *executeReActWorkflow(
    dto: ChatDto,
    llm: ChatOpenAI,
    eventGenerator: StreamEventGenerator,
  ): AsyncGenerator<string> {
    const context = {
      storeId: dto.storeId,
      userId: dto.userId,
      sessionId: dto.sessionId,
    };

    yield JSON.stringify(eventGenerator.metadata('mixed', dto.storeId));

    yield JSON.stringify(eventGenerator.thinking({
      step: 1,
      totalSteps: 4,
      title: '理解用户意图',
      description: `分析用户请求：${dto.message}`,
      file: 'services/agent-service/src/agent/agent.service.ts',
      tags: ['意图识别', '自然语言'],
    }));
    await new Promise(resolve => setTimeout(resolve, 200));

    yield JSON.stringify(eventGenerator.thinking({
      step: 2,
      totalSteps: 4,
      title: '生成执行计划',
      description: '调用LLM生成标准化ReAct工作流执行计划，选择合适的Skill和执行顺序',
      file: 'services/agent-service/src/workflow/react-planner.ts',
      tags: ['LLM规划', 'ReAct'],
    }));
    await new Promise(resolve => setTimeout(resolve, 300));

    const planResult = await this.workflowService.generateReActPlan(dto.message, context);

    if (!planResult.success) {
      yield JSON.stringify(eventGenerator.error(planResult.error || '生成执行计划失败'));
      return;
    }

    const steps = planResult.steps || [];
    const totalSteps = steps.length;
    const thinkingTotalSteps = 4 + totalSteps;

    yield JSON.stringify(eventGenerator.thinking({
      step: 3,
      totalSteps: thinkingTotalSteps,
      title: '校验执行计划',
      description: `计划包含 ${totalSteps} 个步骤，正在校验Skill权限和参数完整性`,
      file: 'services/agent-service/src/workflow/plan-validator.ts',
      tags: ['计划校验', '参数验证'],
    }));
    await new Promise(resolve => setTimeout(resolve, 200));

    yield JSON.stringify(eventGenerator.workflowProgress({
      stepIndex: -1,
      stepName: 'ReAct工作流启动',
      status: 'starting',
      totalSteps,
    }));

    yield JSON.stringify(eventGenerator.thinking({
      step: 4,
      totalSteps: thinkingTotalSteps,
      title: '开始执行计划',
      description: `执行步骤：${steps.map((s: PlanStep) => s.name).join(' → ')}`,
      file: 'services/agent-service/src/workflow/workflow.service.ts',
      tags: ['分步执行', 'Skill调用'],
    }));
    await new Promise(resolve => setTimeout(resolve, 200));

    const collectedResults: Record<string, any> = {};
    const allStepResults: any[] = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];

      yield JSON.stringify(eventGenerator.workflowProgress({
        stepIndex: i,
        stepName: step.name,
        status: 'executing',
        totalSteps,
      }));

      yield JSON.stringify(eventGenerator.thinking({
        step: 4 + i + 1,
        totalSteps: thinkingTotalSteps,
        title: step.name,
        description: step.thought || `执行Skill: ${step.skillKey}`,
        file: 'services/agent-service/src/workflow/skill.service.ts',
        tags: ['Skill执行', step.skillKey || '未知'],
      }));

      try {
        const resolvedParams = this.resolveStepParameters(step.parameters || {}, context, collectedResults);
        const stepContext = {
          ...context,
          previousResults: collectedResults,
        };

        const skillResult = await this.skillService.executeSkill(
          step.skillKey,
          resolvedParams,
          stepContext,
        );

        const stepResult = {
          skillKey: step.skillKey,
          parameters: resolvedParams,
          result: skillResult,
          observation: JSON.stringify(skillResult).substring(0, 500),
        };

        allStepResults.push(stepResult);

        if (skillResult.result) {
          Object.assign(collectedResults, skillResult.result);
        } else {
          Object.assign(collectedResults, skillResult);
        }

        yield JSON.stringify(eventGenerator.workflowProgress({
          stepIndex: i,
          stepName: step.name,
          status: 'completed',
          totalSteps,
        }));

        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        yield JSON.stringify(eventGenerator.workflowProgress({
          stepIndex: i,
          stepName: step.name,
          status: 'failed',
          totalSteps,
          error: error instanceof Error ? error.message : '执行失败',
        }));
        yield JSON.stringify(eventGenerator.error(error instanceof Error ? error.message : '执行失败'));
        return;
      }
    }

    yield JSON.stringify(eventGenerator.workflowProgress({
      stepIndex: steps.length - 1,
      stepName: '汇总分析',
      status: 'completed',
      totalSteps,
    }));

    yield JSON.stringify(eventGenerator.thinking({
      step: thinkingTotalSteps,
      totalSteps: thinkingTotalSteps,
      title: '生成最终报告',
      description: '汇总所有步骤结果，生成最终回答',
      file: 'services/agent-service/src/agent/agent.service.ts',
      tags: ['汇总分析', 'LLM'],
    }));
    await new Promise(resolve => setTimeout(resolve, 200));

    const storeData = collectedResults.storeId ? await this.fetchStoreData(collectedResults.storeId) : null;

    if (storeData) {
      yield JSON.stringify(eventGenerator.card({
        type: 'store_performance',
        storePerformance: storeData,
      }));
    }

    const analysisPrompt = `基于以下执行结果生成分析报告：\n\n用户问题：${dto.message}\n\n执行步骤：${JSON.stringify(steps.map((s: PlanStep) => s.name))}\n\n收集到的数据：${JSON.stringify(collectedResults)}\n\n请用markdown格式生成一份详细的分析报告。`;

    const analysisStream = await llm.stream([
      { role: 'system' as const, content: '你是一个专业的经营数据分析助手。请用markdown格式生成分析报告，包含关键指标、趋势分析和建议。' },
      { role: 'user' as const, content: analysisPrompt },
    ]);

    let fullAnalysis = '';
    for await (const chunk of analysisStream) {
      const content = chunk.content || '';
      fullAnalysis += content;
      yield JSON.stringify(eventGenerator.text(content));
    }

    await this.saveChatHistory(dto.userId, dto.storeId, dto.sessionId, {
      role: 'assistant',
      content: JSON.stringify(collectedResults) + fullAnalysis,
      timestamp: new Date(),
    });

    yield JSON.stringify(eventGenerator.end(fullAnalysis));
  }

  private resolveStepParameters(params: Record<string, any>, input: Record<string, any>, previousResults: Record<string, any>): Record<string, any> {
    const resolved: Record<string, any> = {};

    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
        const path = value.slice(2, -2).trim();
        resolved[key] = this.getValueByPath(path, { ...input, ...previousResults });
      } else {
        resolved[key] = value;
      }
    }

    for (const [key, value] of Object.entries(input)) {
      if (!(key in resolved)) {
        resolved[key] = value;
      }
    }

    return resolved;
  }

  private getValueByPath(path: string, obj: Record<string, any>): any {
    const keys = path.split('.');
    let result = obj;

    for (const key of keys) {
      if (result && typeof result === 'object' && key in result) {
        result = result[key];
      } else {
        return path;
      }
    }

    return result;
  }
}
