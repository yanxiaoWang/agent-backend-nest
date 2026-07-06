import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { CreateSkillDto, UpdateSkillDto } from './dto/index.js';
import { Skill, SkillType } from '@prisma/client';

@Injectable()
export class SkillService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async create(dto: CreateSkillDto): Promise<Skill> {
    const existing = await this.prisma.skill.findUnique({
      where: { key: dto.key },
    });

    if (existing) {
      throw new BusinessException('Skill key already exists');
    }

    const skill = await this.prisma.skill.create({
      data: dto,
    });

    await this.cacheSkill(skill);
    return skill;
  }

  async findOne(id: string): Promise<Skill> {
    const cached = await this.getCachedSkill(id);
    if (cached) return cached;

    const skill = await this.prisma.skill.findUnique({
      where: { id },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    await this.cacheSkill(skill);
    return skill;
  }

  async findByKey(key: string): Promise<Skill> {
    const cached = await this.getCachedSkillByKey(key);
    if (cached) return cached;

    const skill = await this.prisma.skill.findUnique({
      where: { key },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    await this.cacheSkill(skill);
    return skill;
  }

  async findAll(page: number, pageSize: number, type?: SkillType) {
    const skip = (page - 1) * pageSize;
    const where = type ? { type } : {};

    const [skills, total] = await Promise.all([
      this.prisma.skill.findMany({
        skip,
        take: pageSize,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.skill.count({ where }),
    ]);

    return {
      data: skills,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async update(id: string, dto: UpdateSkillDto): Promise<Skill> {
    const skill = await this.prisma.skill.findUnique({ where: { id } });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    if (dto.key && dto.key !== skill.key) {
      const existing = await this.prisma.skill.findUnique({
        where: { key: dto.key },
      });

      if (existing) {
        throw new BusinessException('Skill key already exists');
      }
    }

    const updated = await this.prisma.skill.update({
      where: { id },
      data: dto,
    });

    await this.cacheSkill(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const skill = await this.prisma.skill.findUnique({ where: { id } });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    await this.prisma.skill.delete({ where: { id } });
    await this.redis.del(`skill:${id}`);
    await this.redis.del(`skill:key:${skill.key}`);
  }

  async findActiveSkills(): Promise<Skill[]> {
    return this.prisma.skill.findMany({
      where: { isActive: true },
    });
  }

  private async cacheSkill(skill: Skill): Promise<void> {
    const data = JSON.stringify(skill);
    await this.redis.set(`skill:${skill.id}`, data, 3600);
    await this.redis.set(`skill:key:${skill.key}`, data, 3600);
  }

  private async getCachedSkill(id: string): Promise<Skill | null> {
    const data = await this.redis.get(`skill:${id}`);
    return data ? JSON.parse(data) : null;
  }

  private async getCachedSkillByKey(key: string): Promise<Skill | null> {
    const data = await this.redis.get(`skill:key:${key}`);
    return data ? JSON.parse(data) : null;
  }
}
