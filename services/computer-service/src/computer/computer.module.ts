import { Module } from '@nestjs/common';
import { ComputerController } from './computer.controller.js';
import { ComputerService } from './computer.service.js';
import { PrismaService, RedisService, ConfigService } from '@agent/core';
import { WsGateway } from './ws.gateway.js';

@Module({
  controllers: [ComputerController],
  providers: [ComputerService, PrismaService, RedisService, ConfigService, WsGateway],
  exports: [ComputerService],
})
export class ComputerModule {}
