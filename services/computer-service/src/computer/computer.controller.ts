import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { ComputerService } from './computer.service.js';
import { CreateSessionDto, ExecuteOperationDto } from './dto/index.js';

@Controller('computer')
export class ComputerController {
  constructor(private computerService: ComputerService) {}

  @Post('sessions')
  async createSession(@Body() dto: CreateSessionDto) {
    return this.computerService.createSession(dto);
  }

  @Get('sessions/:id')
  async getSession(@Param('id') id: string) {
    return this.computerService.getSession(id);
  }

  @Put('sessions/:id/status')
  async updateSessionStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.computerService.updateSessionStatus(id, body.status as any);
  }

  @Delete('sessions/:id')
  async deleteSession(@Param('id') id: string) {
    await this.computerService.deleteSession(id);
    return { message: 'Session deleted successfully' };
  }

  @Get('sessions')
  async listSessions(
    @Query('userId') userId?: string,
    @Query('storeId') storeId?: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.computerService.listSessions(userId, storeId, page, pageSize);
  }

  @Post('operations')
  async executeOperation(@Body() dto: ExecuteOperationDto) {
    return this.computerService.executeOperation(dto);
  }

  @Get('operations/:id')
  async getOperation(@Param('id') id: string) {
    return this.computerService.getOperation(id);
  }

  @Get('sessions/:sessionId/operations')
  async getOperations(
    @Param('sessionId') sessionId: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.computerService.getOperations(sessionId, page, pageSize);
  }
}
