import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { KBType } from '@prisma/client';

export class UpdateKnowledgeDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(KBType)
  type?: KBType;

  @IsOptional()
  @IsString()
  storeId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
