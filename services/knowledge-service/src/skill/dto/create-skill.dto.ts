import { IsString, IsOptional, IsBoolean, IsJSON, IsEnum } from 'class-validator';
import { SkillType } from '@prisma/client';

export class CreateSkillDto {
  @IsString()
  name: string;

  @IsString()
  key: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(SkillType)
  type: SkillType;

  @IsJSON()
  config: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  storeId?: string;
}
