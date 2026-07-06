import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService, ConfigService } from '@agent/core';
import { NotFoundException, BusinessException } from '@agent/core';
import { CreateKnowledgeDto, UpdateKnowledgeDto } from './dto/index.js';
import { KnowledgeBase, Document, KBType, DocStatus, TaskStatus } from '@prisma/client';
import { DocumentParserService } from './document-parser.service.js';
import { MinioService } from './minio.service.js';
import { TaskQueueService } from './task-queue.service.js';
import { DocumentSplitterService } from './document-splitter.service.js';
import { ElasticsearchService } from './elasticsearch.service.js';
import { Neo4jService } from './neo4j.service.js';

@Injectable()
export class KnowledgeService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private config: ConfigService,
    private documentParser: DocumentParserService,
    private minioService: MinioService,
    private taskQueue: TaskQueueService,
    private documentSplitter: DocumentSplitterService,
    private elasticsearchService: ElasticsearchService,
    private neo4jService: Neo4jService,
  ) {
    this.taskQueue.setTaskHandler((task) => this.processDocument(task.documentId));
  }

  async create(dto: CreateKnowledgeDto): Promise<KnowledgeBase> {
    return this.prisma.knowledgeBase.create({
      data: dto,
    });
  }

  async findOne(id: string): Promise<KnowledgeBase> {
    const kb = await this.prisma.knowledgeBase.findUnique({
      where: { id },
      include: { documents: true },
    });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    return kb;
  }

  async findAll(page: number, pageSize: number, type?: KBType) {
    const skip = (page - 1) * pageSize;
    const where = type ? { type } : {};

    const [kbs, total] = await Promise.all([
      this.prisma.knowledgeBase.findMany({
        skip,
        take: pageSize,
        where,
        include: { documents: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.knowledgeBase.count({ where }),
    ]);

    return {
      data: kbs,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async update(id: string, dto: UpdateKnowledgeDto): Promise<KnowledgeBase> {
    const kb = await this.prisma.knowledgeBase.findUnique({ where: { id } });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    return this.prisma.knowledgeBase.update({
      where: { id },
      data: dto,
    });
  }

  async delete(id: string): Promise<void> {
    const kb = await this.prisma.knowledgeBase.findUnique({ where: { id } });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    await this.prisma.document.deleteMany({ where: { kbId: id } });
    await this.prisma.knowledgeBase.delete({ where: { id } });
  }

  async uploadDocument(kbId: string, file: Buffer, fileName: string): Promise<Document> {
    const kb = await this.prisma.knowledgeBase.findUnique({ where: { id: kbId } });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    const fileType = fileName.split('.').pop()?.toLowerCase() || 'txt';

    let content = '';
    let metadata: Record<string, any> = {};

    try {
      const parsed = await this.documentParser.parseFile(file, fileName);
      content = parsed.content;
      metadata = parsed.metadata;
    } catch {
      content = file.toString('utf-8');
    }

    const document = await this.prisma.document.create({
      data: {
        kbId,
        title: fileName,
        content,
        fileType,
        status: 'PROCESSING',
        metadata: {
          ...metadata,
          fileName,
          fileSize: file.length,
          uploadedAt: new Date().toISOString(),
        },
      },
    });

    await this.prisma.documentTask.create({
      data: {
        documentId: document.id,
        status: 'UPLOADING',
        progress: 10,
        step: 'uploading',
        message: '开始上传文件',
      },
    });

    await this.taskQueue.addTask({
      documentId: document.id,
      kbId,
      fileName,
      fileType,
    });

    return document;
  }

  async uploadDocuments(kbId: string, files: Array<{ buffer: Buffer; filename: string }>): Promise<Document[]> {
    const results: Document[] = [];

    for (const file of files) {
      try {
        const doc = await this.uploadDocument(kbId, file.buffer, file.filename);
        results.push(doc);
      } catch {
        results.push({
          id: '',
          kbId,
          title: file.filename,
          content: '',
          sourceUrl: null,
          fileType: file.filename.split('.').pop()?.toLowerCase() || 'txt',
          status: 'FAILED',
          metadata: { error: 'Upload failed' },
          createdAt: new Date(),
          updatedAt: new Date(),
        } as Document);
      }
    }

    return results;
  }

  async processDocument(documentId: string): Promise<void> {
    const document = await this.prisma.document.findUnique({ where: { id: documentId } });
    if (!document) return;

    try {
      await this.updateTaskStatus(documentId, 'PARSING', 20, 'parsing', '解析文档内容');

      let sourceUrl = '';
      if (this.minioService.isEnabled()) {
        sourceUrl = await this.minioService.uploadFile(Buffer.from(document.content || ''), document.title);
      }

      await this.updateTaskStatus(documentId, 'INDEXING', 30, 'indexing', '建立文档索引');

      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          sourceUrl,
          status: 'INDEXED',
        },
      });

      await this.updateTaskStatus(documentId, 'COMPLETED', 100, 'completed', '处理完成');

    } catch (error) {
      await this.updateTaskStatus(documentId, 'FAILED', 0, 'failed', (error as Error).message);
      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: 'FAILED' },
      });
    }
  }

  private async updateTaskStatus(documentId: string, status: TaskStatus, progress: number, step: string, message?: string): Promise<void> {
    await this.prisma.documentTask.updateMany({
      where: { documentId },
      data: { status, progress, step, message, updatedAt: new Date() },
    });
    await this.taskQueue.updateTaskStatus(documentId, status, progress, step, message);
  }

  async getTaskStatus(documentId: string): Promise<any> {
    const task = await this.prisma.documentTask.findFirst({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
    });

    if (task) {
      return {
        documentId: task.documentId,
        status: task.status,
        progress: task.progress,
        step: task.step,
        message: task.message,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      };
    }

    return this.taskQueue.getTaskStatus(documentId);
  }

  async importFromUrl(kbId: string, url: string): Promise<Document> {
    const kb = await this.prisma.knowledgeBase.findUnique({ where: { id: kbId } });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    const document = await this.prisma.document.create({
      data: {
        kbId,
        title: url,
        content: '',
        fileType: 'url',
        status: 'PROCESSING',
        sourceUrl: url,
        metadata: { url },
      },
    });

    await this.prisma.documentTask.create({
      data: {
        documentId: document.id,
        status: 'PARSING',
        progress: 10,
        step: 'fetching',
        message: '开始抓取网页内容',
      },
    });

    try {
      const fetched = await this.documentParser.fetchUrl(url);

      await this.prisma.document.update({
        where: { id: document.id },
        data: {
          title: fetched.title,
          content: fetched.content,
          status: 'INDEXED',
          metadata: {
            url,
            fetchedAt: new Date().toISOString(),
          },
        },
      });

      await this.processDocument(document.id);

      return this.prisma.document.findUnique({ where: { id: document.id } }) as Promise<Document>;
    } catch {
      await this.updateTaskStatus(document.id, 'FAILED', 0, 'failed', '抓取失败');
      return this.prisma.document.update({
        where: { id: document.id },
        data: { status: 'FAILED' },
      });
    }
  }

  async addDocument(kbId: string, content: string, title: string, fileType: string, metadata?: Record<string, any>): Promise<Document> {
    const kb = await this.prisma.knowledgeBase.findUnique({ where: { id: kbId } });

    if (!kb) {
      throw new NotFoundException('Knowledge base not found');
    }

    const document = await this.prisma.document.create({
      data: {
        kbId,
        title,
        content,
        fileType,
        status: 'INDEXED',
        metadata,
      },
    });

    await this.processDocument(document.id);

    return document;
  }

  async search(query: string, kbId?: string, limit: number = 5): Promise<any[]> {
    const esResults = await this.elasticsearchService.search(query, kbId, limit);
    
    if (esResults.length > 0) {
      return esResults;
    }

    const where: Record<string, any> = { status: 'INDEXED' };
    if (kbId) where.kbId = kbId;

    const documents = await this.prisma.document.findMany({
      where,
      take: limit,
    });

    return documents.map(doc => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      score: 1,
      metadata: doc.metadata || {},
    }));
  }

  async deleteDocument(docId: string): Promise<void> {
    const document = await this.prisma.document.findUnique({ where: { id: docId } });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    await this.elasticsearchService.deleteDocument(docId);
    await this.prisma.vectorChunk.deleteMany({ where: { documentId: docId } });
    await this.prisma.documentTask.deleteMany({ where: { documentId: docId } });
    await this.prisma.document.delete({ where: { id: docId } });
  }

  async getDocuments(kbId: string, page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;

    const [documents, total] = await Promise.all([
      this.prisma.document.findMany({
        skip,
        take: pageSize,
        where: { kbId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.document.count({ where: { kbId } }),
    ]);

    return {
      data: documents,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getDocumentChunks(documentId: string): Promise<any[]> {
    const chunks = await this.prisma.vectorChunk.findMany({
      where: { documentId },
      orderBy: { createdAt: 'asc' },
    });

    return chunks.map(chunk => ({
      id: chunk.id,
      content: chunk.content,
      metadata: chunk.metadata || {},
      createdAt: chunk.createdAt,
    }));
  }
}
