export type MessageType = 'text' | 'card' | 'markdown' | 'mixed';

export type CardType = 
  | 'store_performance'
  | 'knowledge_base'
  | 'workflow'
  | 'chart'
  | 'table'
  | 'alert'
  | 'review'
  | 'task'
  | 'order';

export type StreamEventType = 'metadata' | 'text' | 'card' | 'end' | 'error' | 'thinking' | 'workflow_progress';

export interface StorePerformanceData {
  storeId: string;
  storeName?: string;
  dateRange: { start: string; end: string };
  revenue: number;
  orders: number;
  avgOrderValue: number;
  customerCount: number;
  conversionRate: number;
  topProducts: string[];
  channelData?: {
    meituan?: number;
    ctrip?: number;
    direct?: number;
    other?: number;
  };
  dataSource: 'database' | 'mock';
}

export interface KnowledgeBaseData {
  query: string;
  results: Array<{
    id: string;
    name: string;
    description: string;
    type: string;
  }>;
}

export interface WorkflowData {
  id: string;
  name: string;
  description: string;
  status?: string;
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie';
  title: string;
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    color?: string;
  }>;
}

export interface TableData {
  title: string;
  columns: string[];
  rows: Array<Record<string, any>>;
}

export interface AlertData {
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}

export interface ReviewData {
  id: string;
  platform: 'meituan' | 'ctrip' | 'douyin';
  score: number;
  content: string;
  customerName: string;
  date: string;
  replyStatus: 'pending' | 'replied';
  tags?: string[];
}

export interface TaskData {
  id: string;
  title: string;
  type: 'repair' | 'cleaning' | 'maintenance' | 'other';
  status: 'pending' | 'processing' | 'completed';
  priority: 'high' | 'medium' | 'low';
  assignee?: string;
  createdAt: string;
  deadline?: string;
}

export interface OrderData {
  id: string;
  orderNo: string;
  customerName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  amount: number;
}

export interface CardPayload {
  type: CardType;
  storePerformance?: StorePerformanceData;
  knowledgeBase?: KnowledgeBaseData;
  workflow?: WorkflowData;
  chart?: ChartData;
  table?: TableData;
  alert?: AlertData;
  review?: ReviewData;
  reviews?: ReviewData[];
  task?: TaskData;
  tasks?: TaskData[];
  order?: OrderData;
  orders?: OrderData[];
}

export interface ThinkingData {
  step: number;
  totalSteps: number;
  title: string;
  description: string;
  code?: string;
  file?: string;
  tags?: string[];
  duration?: number;
}

export interface WorkflowProgressData {
  stepIndex: number;
  stepName: string;
  status: 'starting' | 'executing' | 'completed' | 'failed';
  totalSteps: number;
  duration?: number;
  error?: string;
}

export interface MetadataPayload {
  messageType: MessageType;
  sessionId: string;
  userId: string;
  storeId?: string;
}

export interface StreamEvent<T = any> {
  eventId: string;
  timestamp: number;
  sequence: number;
  traceId: string;
  type: StreamEventType;
  payload: T;
}

export class ChatResponse {
  sessionId: string;
  timestamp: Date;
  messageType: MessageType;
  content?: string;
  card?: CardPayload;
  dataSource?: 'database' | 'mock' | 'api';

  static text(sessionId: string, content: string, dataSource?: 'database' | 'mock' | 'api'): ChatResponse {
    return {
      sessionId,
      timestamp: new Date(),
      messageType: 'markdown',
      content,
      dataSource,
    };
  }

  static card(sessionId: string, card: CardPayload, dataSource?: 'database' | 'mock' | 'api'): ChatResponse {
    return {
      sessionId,
      timestamp: new Date(),
      messageType: 'card',
      card,
      dataSource,
    };
  }

  static markdown(sessionId: string, content: string, dataSource?: 'database' | 'mock' | 'api'): ChatResponse {
    return {
      sessionId,
      timestamp: new Date(),
      messageType: 'markdown',
      content,
      dataSource,
    };
  }
}