import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { KBType } from '@prisma/client';

export class CreateKnowledgeDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(KBType)
  type: KBType;

  @IsOptional()
  @IsString()
  storeId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
