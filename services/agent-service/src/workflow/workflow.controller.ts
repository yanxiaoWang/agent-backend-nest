import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { WorkflowService } from './workflow.service.js';
import { CreateWorkflowDto, ExecuteWorkflowDto } from './dto/index.js';

@Controller('workflows')
export class WorkflowController {
  constructor(private workflowService: WorkflowService) {}

  @Post()
  async create(@Body() dto: CreateWorkflowDto) {
    return this.workflowService.create(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.workflowService.findOne(id);
  }

  @Get('key/:key')
  async findByKey(@Param('key') key: string) {
    return this.workflowService.findByKey(key);
  }

  @Get()
  async findAll(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.workflowService.findAll(page, pageSize);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: CreateWorkflowDto) {
    return this.workflowService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.workflowService.delete(id);
    return { message: 'Workflow deleted successfully' };
  }

  @Post('execute')
  async execute(@Body() dto: ExecuteWorkflowDto) {
    return this.workflowService.execute(dto);
  }

  @Get('plans/:planId')
  async getPlanStatus(@Param('planId') planId: string) {
    return this.workflowService.getPlanStatus(planId);
  }

  @Get('plans')
  async listPlans(
    @Query('workflowKey') workflowKey?: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.workflowService.listPlans(workflowKey, page, pageSize);
  }
}
