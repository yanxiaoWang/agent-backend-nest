import { IsString, IsObject } from 'class-validator';

export class ExecuteWorkflowDto {
  @IsString()
  workflowKey: string;

  @IsObject()
  input: Record<string, any>;
}
