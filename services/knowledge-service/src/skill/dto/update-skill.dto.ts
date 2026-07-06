import { IsString, IsOptional, IsBoolean, IsJSON, IsEnum } from 'class-validator';
import { SkillType } from '@prisma/client';

export class UpdateSkillDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  key?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SkillType)
  type?: SkillType;

  @IsOptional()
  @IsJSON()
  config?: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  storeId?: string;
}
