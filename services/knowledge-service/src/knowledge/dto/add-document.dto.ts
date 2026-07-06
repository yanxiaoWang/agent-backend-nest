import { IsString, IsOptional, IsJSON } from 'class-validator';

export class AddDocumentDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsString()
  fileType: string;

  @IsOptional()
  @IsJSON()
  metadata?: any;
}
