import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { SyncService } from './sync.service.js';
import { CreateSyncAccountDto, UpdateSyncAccountDto } from './dto/index.js';

@Controller('sync')
export class SyncController {
  constructor(private syncService: SyncService) {}

  @Post('accounts')
  async createAccount(@Body() dto: CreateSyncAccountDto) {
    return this.syncService.createAccount(dto);
  }

  @Get('accounts/:id')
  async getAccount(@Param('id') id: string) {
    return this.syncService.getAccount(id);
  }

  @Put('accounts/:id')
  async updateAccount(@Param('id') id: string, @Body() dto: UpdateSyncAccountDto) {
    return this.syncService.updateAccount(id, dto);
  }

  @Delete('accounts/:id')
  async deleteAccount(@Param('id') id: string) {
    await this.syncService.deleteAccount(id);
    return { message: 'Sync account deleted successfully' };
  }

  @Get('accounts')
  async listAccounts(
    @Query('storeId') storeId?: string,
    @Query('platform') platform?: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.syncService.listAccounts(storeId, platform, page, pageSize);
  }

  @Post('accounts/:id/sync')
  async sync(@Param('id') id: string) {
    return this.syncService.sync(id);
  }

  @Post('sync-all')
  async syncAll(@Query('storeId') storeId?: string) {
    return this.syncService.syncAll(storeId);
  }

  @Get('logs')
  async getSyncLogs(
    @Query('accountId') accountId?: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.syncService.getSyncLogs(accountId, page, pageSize);
  }

  @Get('logs/:id')
  async getSyncLog(@Param('id') id: string) {
    return this.syncService.getSyncLog(id);
  }
}
