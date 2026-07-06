import { Controller, Post, Get, Delete, Body, Param, Query, Res, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { Response } from 'express';
import { AgentService } from './agent.service.js';
import { ChatDto } from './dto/index.js';

@Controller('agent')
@UseInterceptors(ClassSerializerInterceptor)
export class AgentController {
  constructor(private agentService: AgentService) {}

  @Post('chat')
  async chat(@Body() dto: ChatDto) {
    return this.agentService.chat(dto);
  }

  @Post('chat/stream')
  async chatStream(@Body() dto: ChatDto, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const stream = this.agentService.streamChat(dto);
      
      for await (const chunk of stream) {
        res.write(`data: ${chunk}\n\n`);
      }
      
      res.end();
    } catch (error) {
      res.write(`data: ${JSON.stringify({ type: 'error', content: error instanceof Error ? error.message : 'Unknown error' })}\n\n`);
      res.end();
    }
  }

  @Get('history/:sessionId')
  async getChatHistory(
    @Param('sessionId') sessionId: string,
    @Query('userId') userId: string,
  ) {
    return this.agentService.getChatHistory(userId, sessionId);
  }

  @Delete('history/:sessionId')
  async clearChatHistory(@Param('sessionId') sessionId: string) {
    await this.agentService.clearChatHistory(sessionId);
    return { message: 'Chat history cleared successfully' };
  }

  @Get('summarize/:sessionId')
  async summarize(@Param('sessionId') sessionId: string) {
    const summary = await this.agentService.summarize(sessionId);
    return { summary };
  }
}
