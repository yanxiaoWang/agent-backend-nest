import { Controller, Get, Post, Put, Delete, Param, Body, Query, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service.js';
import { CreateKnowledgeDto, UpdateKnowledgeDto, AddDocumentDto, ImportUrlDto } from './dto/index.js';
import { KBType } from '@prisma/client';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

@Controller('knowledge')
export class KnowledgeController {
  constructor(private knowledgeService: KnowledgeService) {}

  @Post()
  async create(@Body() dto: CreateKnowledgeDto) {
    return this.knowledgeService.create(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.knowledgeService.findOne(id);
  }

  @Get()
  async findAll(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
    @Query('type') type?: KBType,
  ) {
    return this.knowledgeService.findAll(parseInt(page), parseInt(pageSize), type);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateKnowledgeDto) {
    return this.knowledgeService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.knowledgeService.delete(id);
    return { message: 'Knowledge base deleted successfully' };
  }

  @Post(':id/documents/upload')
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'files', maxCount: 10 },
  ], {
    preservePath: true,
  }))
  async uploadDocuments(
    @Param('id') id: string,
    @UploadedFiles() files: { files?: any[] },
  ) {
    const fileList = files.files || [];
    const documents = await this.knowledgeService.uploadDocuments(id, fileList.map(f => ({
      buffer: f.buffer,
      filename: decodeURIComponent(f.originalname),
    })));
    return {
      message: `Successfully uploaded ${documents.filter(d => d.status === 'INDEXED').length} of ${documents.length} files`,
      documents,
    };
  }

  @Post(':id/documents/import-url')
  async importFromUrl(@Param('id') id: string, @Body() dto: ImportUrlDto) {
    const document = await this.knowledgeService.importFromUrl(id, dto.url);
    return {
      message: document.status === 'INDEXED' ? 'URL imported successfully' : 'Failed to import URL',
      document,
    };
  }

  @Post(':id/documents')
  async addDocument(@Param('id') id: string, @Body() dto: AddDocumentDto) {
    return this.knowledgeService.addDocument(
      id,
      dto.content,
      dto.title,
      dto.fileType,
      dto.metadata,
    );
  }

  @Get(':id/documents')
  async getDocuments(
    @Param('id') id: string,
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '20',
  ) {
    return this.knowledgeService.getDocuments(id, parseInt(page), parseInt(pageSize));
  }

  @Delete('documents/:docId')
  async deleteDocument(@Param('docId') docId: string) {
    await this.knowledgeService.deleteDocument(docId);
    return { message: 'Document deleted successfully' };
  }

  @Get('search')
  async search(
    @Query('query') query: string,
    @Query('kbId') kbId?: string,
    @Query('limit') limit: number = 5,
  ) {
    return this.knowledgeService.search(query, kbId, limit);
  }

  @Get('tasks/:documentId/status')
  async getTaskStatus(@Param('documentId') documentId: string) {
    return this.knowledgeService.getTaskStatus(documentId);
  }

  @Get('documents/:docId/chunks')
  async getDocumentChunks(@Param('docId') docId: string) {
    return this.knowledgeService.getDocumentChunks(docId);
  }
}