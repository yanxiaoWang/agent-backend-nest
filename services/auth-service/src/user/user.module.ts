import { Module } from '@nestjs/common';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';
import { PrismaService, RedisService, ConfigService } from '@agent/core';

@Module({
  controllers: [UserController],
  providers: [UserService, PrismaService, RedisService, ConfigService],
  exports: [UserService],
})
export class UserModule {}
