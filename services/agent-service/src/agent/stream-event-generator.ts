import { StreamEvent, StreamEventType, ThinkingData, WorkflowProgressData, MetadataPayload, CardPayload } from './dto/response.dto.js';

export class StreamEventGenerator {
  private sequence: number = 0;
  private readonly traceId: string;
  private readonly sessionId: string;
  private readonly userId: string;

  constructor(sessionId: string, userId: string) {
    this.sessionId = sessionId;
    this.userId = userId;
    this.traceId = this.generateTraceId();
  }

  private generateTraceId(): string {
    return `${this.sessionId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateEventId(): string {
    return `evt-${this.traceId}-${++this.sequence}`;
  }

  metadata(messageType: string, storeId?: string): StreamEvent<MetadataPayload> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'metadata',
      payload: {
        messageType: messageType as any,
        sessionId: this.sessionId,
        userId: this.userId,
        storeId,
      },
    };
  }

  thinking(thinking: Omit<ThinkingData, 'duration'>): StreamEvent<ThinkingData> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'thinking',
      payload: thinking,
    };
  }

  workflowProgress(progress: Omit<WorkflowProgressData, 'duration'>): StreamEvent<WorkflowProgressData> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'workflow_progress',
      payload: progress,
    };
  }

  text(content: string | any[]): StreamEvent<{ content: string }> {
    const contentStr = Array.isArray(content) ? content.map((c: any) => c.content || '').join('') : content;
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'text',
      payload: { content: contentStr },
    };
  }

  card(card: CardPayload): StreamEvent<CardPayload> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'card',
      payload: card,
    };
  }

  end(content?: string): StreamEvent<{ content?: string; traceId: string }> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'end',
      payload: { content, traceId: this.traceId },
    };
  }

  error(error: string): StreamEvent<{ error: string; traceId: string }> {
    return {
      eventId: this.generateEventId(),
      timestamp: Date.now(),
      sequence: this.sequence,
      traceId: this.traceId,
      type: 'error',
      payload: { error, traceId: this.traceId },
    };
  }

  getTraceId(): string {
    return this.traceId;
  }

  getSequence(): number {
    return this.sequence;
  }
}