import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { SkillService } from './skill.service.js';
import { CreateSkillDto, UpdateSkillDto } from './dto/index.js';
import { SkillType } from '@prisma/client';

@Controller('skills')
export class SkillController {
  constructor(private skillService: SkillService) {}

  @Post()
  async create(@Body() dto: CreateSkillDto) {
    return this.skillService.create(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.skillService.findOne(id);
  }

  @Get('key/:key')
  async findByKey(@Param('key') key: string) {
    return this.skillService.findByKey(key);
  }

  @Get()
  async findAll(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('type') type?: SkillType,
  ) {
    return this.skillService.findAll(page, pageSize, type);
  }

  @Get('active/list')
  async findActiveSkills() {
    return this.skillService.findActiveSkills();
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateSkillDto) {
    return this.skillService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.skillService.delete(id);
    return { message: 'Skill deleted successfully' };
  }
}
