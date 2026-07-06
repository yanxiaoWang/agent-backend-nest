import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { QuickActionService, CreateQuickActionDto, UpdateQuickActionDto } from './quick-action.service.js';

@Controller('quick-action')
@UseInterceptors(ClassSerializerInterceptor)
export class QuickActionController {
  constructor(private quickActionService: QuickActionService) {}

  @Post()
  async create(@Body() dto: CreateQuickActionDto) {
    return this.quickActionService.create(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.quickActionService.findOne(id);
  }

  @Get('key/:key')
  async findByKey(@Param('key') key: string) {
    return this.quickActionService.findByKey(key);
  }

  @Get('store/:storeId')
  async findByStore(@Param('storeId') storeId: string) {
    return this.quickActionService.findByStore(storeId);
  }

  @Get()
  async findAll(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
    @Query('storeId') storeId?: string,
  ) {
    return this.quickActionService.findAll(parseInt(page, 10) || 1, parseInt(pageSize, 10) || 20, storeId);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateQuickActionDto) {
    return this.quickActionService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.quickActionService.delete(id);
    return { message: 'QuickAction deleted successfully' };
  }

  @Post('execute/:key')
  async execute(
    @Param('key') key: string,
    @Body() body: { storeId?: string; input?: Record<string, any> },
  ) {
    return this.quickActionService.execute(key, body.storeId, body.input);
  }
}
