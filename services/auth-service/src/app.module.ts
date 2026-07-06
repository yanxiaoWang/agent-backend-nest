import { Module } from '@nestjs/common';
import { ConfigModule, PrismaService, RedisService } from '@agent/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    AuthModule,
    UserModule,
  ],
  providers: [PrismaService, RedisService],
})
export class AppModule {}
