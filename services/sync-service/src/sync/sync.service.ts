import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { CreateSyncAccountDto, UpdateSyncAccountDto } from './dto/index.js';
import { SyncAccount, SyncLog } from '@prisma/client';
import axios from 'axios';

@Injectable()
export class SyncService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async createAccount(dto: CreateSyncAccountDto): Promise<SyncAccount> {
    const existing = await this.prisma.syncAccount.findFirst({
      where: { storeId: dto.storeId, platform: dto.platform },
    });

    if (existing) {
      throw new BusinessException('Account already exists for this platform');
    }

    return this.prisma.syncAccount.create({
      data: dto,
    });
  }

  async getAccount(id: string): Promise<SyncAccount> {
    const account = await this.prisma.syncAccount.findUnique({
      where: { id },
      include: { store: true, syncLogs: true },
    });

    if (!account) {
      throw new NotFoundException('Sync account not found');
    }

    return account;
  }

  async updateAccount(id: string, dto: UpdateSyncAccountDto): Promise<SyncAccount> {
    const account = await this.prisma.syncAccount.findUnique({ where: { id } });

    if (!account) {
      throw new NotFoundException('Sync account not found');
    }

    return this.prisma.syncAccount.update({
      where: { id },
      data: dto,
    });
  }

  async deleteAccount(id: string): Promise<void> {
    const account = await this.prisma.syncAccount.findUnique({ where: { id } });

    if (!account) {
      throw new NotFoundException('Sync account not found');
    }

    await this.prisma.syncLog.deleteMany({ where: { accountId: id } });
    await this.prisma.syncAccount.delete({ where: { id } });
  }

  async listAccounts(storeId?: string, platform?: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (storeId) where.storeId = storeId;
    if (platform) where.platform = platform;

    const [accounts, total] = await Promise.all([
      this.prisma.syncAccount.findMany({
        skip,
        take: pageSize,
        where,
        include: { store: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.syncAccount.count({ where }),
    ]);

    return {
      data: accounts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async sync(id: string): Promise<SyncLog> {
    const account = await this.prisma.syncAccount.findUnique({
      where: { id },
      include: { store: true },
    });

    if (!account) {
      throw new NotFoundException('Sync account not found');
    }

    if (account.status !== 'ACTIVE') {
      throw new BusinessException('Account is not active');
    }

    const syncLog = await this.prisma.syncLog.create({
      data: {
        accountId: id,
        syncType: account.platform.toString(),
        status: 'SUCCESS',
      },
    });

    try {
      const result = await this.executeSync(account);

      await this.prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'SUCCESS',
          message: 'Sync completed successfully',
          data: JSON.stringify(result),
        },
      });

      await this.prisma.syncAccount.update({
        where: { id },
        data: { lastSyncAt: new Date() },
      });

      const updatedLog = await this.prisma.syncLog.findUnique({ where: { id: syncLog.id } });
      if (!updatedLog) {
        throw new NotFoundException('Sync log not found');
      }
      return updatedLog;
    } catch (error) {
      await this.prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'FAILED',
          message: (error as Error).message,
        },
      });

      await this.prisma.syncAccount.update({
        where: { id },
        data: { status: 'ERROR' },
      });

      throw error;
    }
  }

  private async executeSync(account: SyncAccount): Promise<any> {
    const credentials = JSON.parse(account.credentials as string);

    switch (account.platform) {
      case 'MEITUAN':
        return this.syncMeituan(account, credentials);
      case 'CTRIP':
        return this.syncCtrip(account, credentials);
      case 'ELEME':
        return this.syncEleme(account, credentials);
      case 'SAAS':
        return this.syncSaaS(account, credentials);
      default:
        return this.syncOther(account, credentials);
    }
  }

  private async syncMeituan(account: SyncAccount, credentials: any): Promise<any> {
    const cacheKey = `sync:meituan:${account.id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const result = {
      platform: 'MEITUAN',
      storeId: account.storeId,
      records: 100,
      data: { orders: [], reviews: [] },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), 300);
    return result;
  }

  private async syncCtrip(account: SyncAccount, credentials: any): Promise<any> {
    const cacheKey = `sync:ctrip:${account.id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const result = {
      platform: 'CTRIP',
      storeId: account.storeId,
      records: 50,
      data: { bookings: [], reviews: [] },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), 300);
    return result;
  }

  private async syncEleme(account: SyncAccount, credentials: any): Promise<any> {
    const cacheKey = `sync:eleme:${account.id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const result = {
      platform: 'ELEME',
      storeId: account.storeId,
      records: 80,
      data: { orders: [], ratings: [] },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), 300);
    return result;
  }

  private async syncSaaS(account: SyncAccount, credentials: any): Promise<any> {
    const cacheKey = `sync:saas:${account.id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const result = {
      platform: 'SAAS',
      storeId: account.storeId,
      records: 200,
      data: { transactions: [], inventory: [] },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), 300);
    return result;
  }

  private async syncOther(account: SyncAccount, credentials: any): Promise<any> {
    return {
      platform: account.platform,
      storeId: account.storeId,
      records: 0,
      data: {},
    };
  }

  async getSyncLogs(accountId?: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (accountId) where.accountId = accountId;

    const [logs, total] = await Promise.all([
      this.prisma.syncLog.findMany({
        skip,
        take: pageSize,
        where,
        include: { account: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.syncLog.count({ where }),
    ]);

    return {
      data: logs,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getSyncLog(id: string): Promise<SyncLog> {
    const log = await this.prisma.syncLog.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!log) {
      throw new NotFoundException('Sync log not found');
    }

    return log;
  }

  async syncAll(storeId?: string): Promise<any[]> {
    const where: any = { status: 'ACTIVE' };
    if (storeId) where.storeId = storeId;

    const accounts = await this.prisma.syncAccount.findMany({ where });
    const results = [];

    for (const account of accounts) {
      try {
        const result = await this.sync(account.id);
        results.push({ accountId: account.id, success: true, result });
      } catch (error) {
        results.push({ accountId: account.id, success: false, error: (error as Error).message });
      }
    }

    return results;
  }
}
