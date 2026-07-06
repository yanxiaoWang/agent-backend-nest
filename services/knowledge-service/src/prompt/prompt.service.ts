import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { CreatePromptDto, UpdatePromptDto } from './dto/index.js';
import { PromptTemplate } from '@prisma/client';

@Injectable()
export class PromptService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async create(dto: CreatePromptDto): Promise<PromptTemplate> {
    const existing = await this.prisma.promptTemplate.findUnique({
      where: { key: dto.key },
    });

    if (existing) {
      throw new BusinessException('Prompt key already exists');
    }

    const prompt = await this.prisma.promptTemplate.create({
      data: dto,
    });

    await this.cachePrompt(prompt);
    return prompt;
  }

  async findOne(id: string): Promise<PromptTemplate> {
    const cached = await this.getCachedPrompt(id);
    if (cached) return cached;

    const prompt = await this.prisma.promptTemplate.findUnique({
      where: { id },
    });

    if (!prompt) {
      throw new NotFoundException('Prompt not found');
    }

    await this.cachePrompt(prompt);
    return prompt;
  }

  async findByKey(key: string): Promise<PromptTemplate> {
    const cached = await this.getCachedPromptByKey(key);
    if (cached) return cached;

    const prompt = await this.prisma.promptTemplate.findUnique({
      where: { key },
    });

    if (!prompt) {
      throw new NotFoundException('Prompt not found');
    }

    await this.cachePrompt(prompt);
    return prompt;
  }

  async findAll(page: number, pageSize: number, category?: string) {
    const skip = (page - 1) * pageSize;
    const where = category ? { category } : {};

    const [prompts, total] = await Promise.all([
      this.prisma.promptTemplate.findMany({
        skip,
        take: pageSize,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.promptTemplate.count({ where }),
    ]);

    return {
      data: prompts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async update(id: string, dto: UpdatePromptDto): Promise<PromptTemplate> {
    const prompt = await this.prisma.promptTemplate.findUnique({ where: { id } });

    if (!prompt) {
      throw new NotFoundException('Prompt not found');
    }

    if (dto.key && dto.key !== prompt.key) {
      const existing = await this.prisma.promptTemplate.findUnique({
        where: { key: dto.key },
      });

      if (existing) {
        throw new BusinessException('Prompt key already exists');
      }
    }

    const updated = await this.prisma.promptTemplate.update({
      where: { id },
      data: dto,
    });

    await this.cachePrompt(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const prompt = await this.prisma.promptTemplate.findUnique({ where: { id } });

    if (!prompt) {
      throw new NotFoundException('Prompt not found');
    }

    await this.prisma.promptTemplate.delete({ where: { id } });
    await this.redis.del(`prompt:${id}`);
    await this.redis.del(`prompt:key:${prompt.key}`);
  }

  async render(key: string, variables: Record<string, any>): Promise<string> {
    const prompt = await this.findByKey(key);
    let content = prompt.content;

    for (const [name, value] of Object.entries(variables)) {
      content = content.replace(new RegExp(`{{${name}}}`, 'g'), String(value));
    }

    return content;
  }

  private async cachePrompt(prompt: PromptTemplate): Promise<void> {
    const data = JSON.stringify(prompt);
    await this.redis.set(`prompt:${prompt.id}`, data, 3600);
    await this.redis.set(`prompt:key:${prompt.key}`, data, 3600);
  }

  private async getCachedPrompt(id: string): Promise<PromptTemplate | null> {
    const data = await this.redis.get(`prompt:${id}`);
    return data ? JSON.parse(data) : null;
  }

  private async getCachedPromptByKey(key: string): Promise<PromptTemplate | null> {
    const data = await this.redis.get(`prompt:key:${key}`);
    return data ? JSON.parse(data) : null;
  }
}
