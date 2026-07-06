import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { PromptService } from './prompt.service.js';
import { CreatePromptDto, UpdatePromptDto } from './dto/index.js';

@Controller('prompts')
export class PromptController {
  constructor(private promptService: PromptService) {}

  @Post()
  async create(@Body() dto: CreatePromptDto) {
    return this.promptService.create(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.promptService.findOne(id);
  }

  @Get('key/:key')
  async findByKey(@Param('key') key: string) {
    return this.promptService.findByKey(key);
  }

  @Get()
  async findAll(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('category') category?: string,
  ) {
    return this.promptService.findAll(page, pageSize, category);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdatePromptDto) {
    return this.promptService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.promptService.delete(id);
    return { message: 'Prompt deleted successfully' };
  }

  @Post('render/:key')
  async render(@Param('key') key: string, @Body() body: { variables: Record<string, any> }) {
    return { content: await this.promptService.render(key, body.variables) };
  }
}
