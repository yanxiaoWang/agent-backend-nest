export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginationResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  storeId?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  user: any;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface AgentResponse {
  content: string;
  sources?: string[];
  toolCalls?: any[];
  finishReason?: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  score: number;
  metadata?: Record<string, any>;
}

export interface SyncResult {
  success: boolean;
  message?: string;
  data?: any;
  records?: number;
}

export interface OperationResult {
  success: boolean;
  message?: string;
  result?: any;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: string;
  config: Record<string, any>;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: any;
}
