import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@agent/core';

@Injectable()
export class Neo4jService implements OnModuleInit {
  private enabled = false;

  constructor(private configService: ConfigService) {}

  onModuleInit(): void {
    this.checkConnection();
  }

  private checkConnection(): void {
    const uri = this.configService.get('NEO4J_URI');
    const user = this.configService.get('NEO4J_USER');
    const password = this.configService.get('NEO4J_PASSWORD');

    if (uri && user && password && uri !== 'bolt://localhost:7687') {
      this.enabled = true;
    }
  }

  async extractEntitiesAndRelations(content: string, documentId: string): Promise<void> {
    if (!this.enabled) return;
  }

  async createNode(label: string, properties: Record<string, any>): Promise<void> {
    if (!this.enabled) return;
  }

  async createRelation(startId: string, endId: string, relationType: string, properties?: Record<string, any>): Promise<void> {
    if (!this.enabled) return;
  }

  async queryEntities(documentId: string): Promise<any[]> {
    if (!this.enabled) return [];
    return [];
  }

  isEnabled(): boolean {
    return this.enabled;
  }
}
