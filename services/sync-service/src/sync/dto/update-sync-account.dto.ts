import { IsString, IsEnum, IsJSON, IsOptional, IsBoolean } from 'class-validator';
import { SyncPlatform, SyncStatus } from '@prisma/client';

export class UpdateSyncAccountDto {
  @IsOptional()
  @IsEnum(SyncPlatform)
  platform?: SyncPlatform;

  @IsOptional()
  @IsJSON()
  credentials?: any;

  @IsOptional()
  @IsEnum(SyncStatus)
  status?: SyncStatus;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
