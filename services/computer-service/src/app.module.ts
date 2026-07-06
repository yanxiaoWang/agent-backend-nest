import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { ComputerModule } from './computer/computer.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    ComputerModule,
  ],
  providers: [PrismaService, RedisService],
})
export class AppModule {}
