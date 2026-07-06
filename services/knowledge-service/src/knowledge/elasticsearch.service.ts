import { Injectable } from '@nestjs/common';

@Injectable()
export class ElasticsearchService {
  private enabled = false;

  async indexDocument(documentId: string, content: string, title: string, fileType: string, kbId: string, metadata?: Record<string, any>): Promise<void> {}

  async indexChunks(documentId: string, chunks: Array<{ content: string; metadata?: Record<string, any> }>): Promise<void> {}

  async search(query: string, kbId?: string, limit: number = 10): Promise<any[]> {
    return [];
  }

  async deleteDocument(documentId: string): Promise<void> {}

  isEnabled(): boolean {
    return this.enabled;
  }
}
