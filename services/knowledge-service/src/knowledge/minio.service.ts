import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@agent/core';
import * as Minio from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private client: Minio.Client | null = null;
  private bucketName = 'knowledge-base';

  constructor(private configService: ConfigService) {}

  onModuleInit(): void {
    this.initializeClient();
  }

  private initializeClient(): void {
    const endpoint = this.configService.get('MINIO_ENDPOINT');
    const accessKey = this.configService.get('MINIO_ACCESS_KEY');
    const secretKey = this.configService.get('MINIO_SECRET_KEY');

    if (!endpoint || !accessKey || !secretKey) {
      return;
    }

    const [host, port] = endpoint.split(':');
    
    this.client = new Minio.Client({
      endPoint: host,
      port: parseInt(port, 10),
      useSSL: false,
      accessKey,
      secretKey,
    });

    this.ensureBucket();
  }

  private async ensureBucket(): Promise<void> {
    if (!this.client) return;

    try {
      const exists = await this.client.bucketExists(this.bucketName);
      if (!exists) {
        await this.client.makeBucket(this.bucketName);
      }
    } catch {
    }
  }

  async uploadFile(file: Buffer, fileName: string): Promise<string> {
    if (!this.client) {
      return '';
    }

    try {
      const objectName = `${Date.now()}-${fileName}`;
      
      await this.client.putObject(
        this.bucketName,
        objectName,
        file,
        file.length,
      );

      const url = await this.client.presignedUrl('GET', this.bucketName, objectName, 60 * 60 * 24 * 365);
      return url;
    } catch {
      return '';
    }
  }

  async uploadImage(file: Buffer, fileName: string): Promise<string> {
    return this.uploadFile(file, `images/${fileName}`);
  }

  async deleteFile(objectName: string): Promise<void> {
    if (!this.client) return;

    try {
      await this.client.removeObject(this.bucketName, objectName);
    } catch {
    }
  }

  isEnabled(): boolean {
    return this.client !== null;
  }
}
