import { IsString, IsOptional, IsBoolean, IsJSON } from 'class-validator';

export class CreatePromptDto {
  @IsString()
  name: string;

  @IsString()
  key: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  category: string;

  @IsJSON()
  variables: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  storeId?: string;
}
