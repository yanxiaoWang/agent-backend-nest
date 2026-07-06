import { IsString, IsObject, IsEnum } from 'class-validator';
import { OperationType } from '@prisma/client';

export class ExecuteOperationDto {
  @IsString()
  sessionId: string;

  @IsEnum(OperationType)
  type: OperationType;

  @IsObject()
  data: Record<string, any>;
}
