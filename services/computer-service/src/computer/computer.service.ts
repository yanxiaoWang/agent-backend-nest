import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { CreateSessionDto, ExecuteOperationDto } from './dto/index.js';
import { ComputerSession, Operation, SessionStatus, OperationStatus } from '@prisma/client';

@Injectable()
export class ComputerService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async createSession(dto: CreateSessionDto): Promise<ComputerSession> {
    const session = await this.prisma.computerSession.create({
      data: {
        userId: dto.userId,
        storeId: dto.storeId,
        status: 'CREATED' as SessionStatus,
      },
    });

    await this.redis.set(`session:${session.id}`, JSON.stringify(session), 3600);

    return session;
  }

  async getSession(id: string): Promise<ComputerSession> {
    const cached = await this.redis.get(`session:${id}`);
    if (cached) return JSON.parse(cached);

    const session = await this.prisma.computerSession.findUnique({
      where: { id },
      include: { user: true, store: true, operations: true },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    return session;
  }

  async updateSessionStatus(id: string, status: SessionStatus): Promise<ComputerSession> {
    const session = await this.prisma.computerSession.findUnique({ where: { id } });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    const updated = await this.prisma.computerSession.update({
      where: { id },
      data: { status },
    });

    await this.redis.set(`session:${id}`, JSON.stringify(updated), 3600);

    return updated;
  }

  async deleteSession(id: string): Promise<void> {
    const session = await this.prisma.computerSession.findUnique({ where: { id } });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    await this.prisma.operation.deleteMany({ where: { sessionId: id } });
    await this.prisma.computerSession.delete({ where: { id } });
    await this.redis.del(`session:${id}`);
  }

  async listSessions(userId?: string, storeId?: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (userId) where.userId = userId;
    if (storeId) where.storeId = storeId;

    const [sessions, total] = await Promise.all([
      this.prisma.computerSession.findMany({
        skip,
        take: pageSize,
        where,
        include: { user: true, store: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.computerSession.count({ where }),
    ]);

    return {
      data: sessions,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async executeOperation(dto: ExecuteOperationDto): Promise<Operation> {
    const session = await this.prisma.computerSession.findUnique({
      where: { id: dto.sessionId },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.status !== 'ACTIVE') {
      throw new BusinessException('Session is not active');
    }

    const operation = await this.prisma.operation.create({
      data: {
        sessionId: dto.sessionId,
        type: dto.type,
        data: JSON.stringify(dto.data),
        status: 'PENDING' as OperationStatus,
      },
    });

    await this.processOperation(operation);

    const result = await this.prisma.operation.findUnique({
      where: { id: operation.id },
    });

    if (!result) {
      throw new NotFoundException('Operation not found');
    }

    return result;
  }

  private async processOperation(operation: Operation): Promise<void> {
    await this.prisma.operation.update({
      where: { id: operation.id },
      data: { status: 'EXECUTING' as OperationStatus },
    });

    try {
      const result = await this.executeComputerOperation(operation);
      await this.prisma.operation.update({
        where: { id: operation.id },
        data: { status: 'COMPLETED' as OperationStatus, result: JSON.stringify(result) },
      });
    } catch (error) {
      await this.prisma.operation.update({
        where: { id: operation.id },
        data: { status: 'FAILED' as OperationStatus, result: JSON.stringify({ error: (error as Error).message }) },
      });
    }
  }

  private async executeComputerOperation(operation: Operation): Promise<any> {
    const data = JSON.parse(operation.data as string);

    switch (operation.type) {
      case 'CLICK':
        return this.handleClick(data);
      case 'TYPE':
        return this.handleType(data);
      case 'SCROLL':
        return this.handleScroll(data);
      case 'NAVIGATE':
        return this.handleNavigate(data);
      case 'CAPTURE':
        return this.handleCapture(data);
      case 'EXECUTE':
        return this.handleExecute(data);
      default:
        throw new Error(`Unsupported operation type: ${operation.type}`);
    }
  }

  private handleClick(data: any): any {
    return { success: true, type: 'CLICK', data };
  }

  private handleType(data: any): any {
    return { success: true, type: 'TYPE', data };
  }

  private handleScroll(data: any): any {
    return { success: true, type: 'SCROLL', data };
  }

  private handleNavigate(data: any): any {
    return { success: true, type: 'NAVIGATE', data };
  }

  private handleCapture(data: any): any {
    return { success: true, type: 'CAPTURE', data };
  }

  private handleExecute(data: any): any {
    return { success: true, type: 'EXECUTE', data };
  }

  async getOperations(sessionId: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const [operations, total] = await Promise.all([
      this.prisma.operation.findMany({
        skip,
        take: pageSize,
        where: { sessionId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.operation.count({ where: { sessionId } }),
    ]);

    return {
      data: operations,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getOperation(id: string): Promise<Operation> {
    const operation = await this.prisma.operation.findUnique({
      where: { id },
      include: { session: true },
    });

    if (!operation) {
      throw new NotFoundException('Operation not found');
    }

    return operation;
  }
}
