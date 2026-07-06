import { IsString, IsEnum, IsJSON, IsOptional, IsBoolean } from 'class-validator';
import { SyncPlatform } from '@prisma/client';

export class CreateSyncAccountDto {
  @IsString()
  storeId: string;

  @IsEnum(SyncPlatform)
  platform: SyncPlatform;

  @IsJSON()
  credentials: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
