import { Injectable } from '@nestjs/common';

interface Chunk {
  content: string;
  startIndex: number;
  endIndex: number;
  metadata?: Record<string, any>;
}

@Injectable()
export class DocumentSplitterService {
  private chunkSize = 500;
  private chunkOverlap = 50;

  splitText(content: string, metadata?: Record<string, any>): Chunk[] {
    const chunks: Chunk[] = [];
    let startIndex = 0;

    while (startIndex < content.length) {
      let endIndex = Math.min(startIndex + this.chunkSize, content.length);

      if (endIndex < content.length) {
        const lastSpace = content.lastIndexOf(' ', endIndex);
        const lastPeriod = content.lastIndexOf('.', endIndex);
        const lastNewline = content.lastIndexOf('\n', endIndex);
        
        const bestSplit = Math.max(lastSpace, lastPeriod, lastNewline);
        if (bestSplit > startIndex + this.chunkSize / 2) {
          endIndex = bestSplit + 1;
        }
      }

      const chunkContent = content.slice(startIndex, endIndex).trim();
      if (chunkContent.length > 0) {
        chunks.push({
          content: chunkContent,
          startIndex,
          endIndex,
          metadata,
        });
      }

      startIndex = endIndex - this.chunkOverlap;
      if (startIndex < 0) startIndex = 0;
    }

    return chunks;
  }

  splitMarkdown(content: string, metadata?: Record<string, any>): Chunk[] {
    const sections = content.split(/\n#{2,}\s/);
    const chunks: Chunk[] = [];
    let currentIndex = 0;

    for (const section of sections) {
      if (section.trim()) {
        const sectionChunks = this.splitText(section.trim(), {
          ...metadata,
          section: section.split('\n')[0].slice(0, 50),
        });
        
        for (const chunk of sectionChunks) {
          chunks.push({
            ...chunk,
            startIndex: currentIndex,
            endIndex: currentIndex + chunk.content.length,
          });
          currentIndex += chunk.content.length + 1;
        }
      }
    }

    return chunks;
  }

  splitDocument(content: string, fileType: string, metadata?: Record<string, any>): Chunk[] {
    if (fileType === 'md' || content.startsWith('#')) {
      return this.splitMarkdown(content, metadata);
    }
    return this.splitText(content, metadata);
  }

  setChunkSize(size: number): void {
    this.chunkSize = size;
  }

  setChunkOverlap(overlap: number): void {
    this.chunkOverlap = overlap;
  }
}
