import { Injectable } from '@nestjs/common';
import pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';
import * as xlsx from 'xlsx';
import * as cheerio from 'cheerio';
import axios from 'axios';

@Injectable()
export class DocumentParserService {
  async parseFile(file: Buffer, fileName: string): Promise<{ content: string; metadata: Record<string, any> }> {
    const fileType = this.getFileType(fileName);
    
    switch (fileType) {
      case 'pdf':
        return this.parsePdf(file);
      case 'doc':
      case 'docx':
        return this.parseDocx(file);
      case 'xls':
      case 'xlsx':
        return this.parseExcel(file);
      case 'txt':
        return this.parseTxt(file);
      case 'md':
        return this.parseMd(file);
      case 'csv':
        return this.parseCsv(file);
      case 'json':
        return this.parseJson(file);
      case 'ppt':
      case 'pptx':
        return this.parsePptx(file);
      default:
        return this.parseTxt(file);
    }
  }

  async fetchUrl(url: string): Promise<{ content: string; title: string }> {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const $ = cheerio.load(response.data);
      $('script, style, nav, header, footer, aside').remove();
      
      const title = $('title').text() || 'Untitled';
      const content = $('article, .article, .content, main, body').text() || $('body').text();
      
      return {
        title,
        content: content.replace(/\s+/g, ' ').trim(),
      };
    } catch (error) {
      throw new Error(`Failed to fetch URL: ${(error as Error).message}`);
    }
  }

  private getFileType(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    return ext || 'txt';
  }

  private async parsePdf(file: Buffer): Promise<{ content: string; metadata: Record<string, any> }> {
    try {
      const data = await pdfParse(file);
      return {
        content: data.text,
        metadata: data.info || {},
      };
    } catch {
      return {
        content: '',
        metadata: {},
      };
    }
  }

  private async parseDocx(file: Buffer): Promise<{ content: string; metadata: Record<string, any> }> {
    try {
      const result = await mammoth.extractRawText({ buffer: file });
      return {
        content: result.value,
        metadata: {},
      };
    } catch {
      return {
        content: '',
        metadata: {},
      };
    }
  }

  private async parseExcel(file: Buffer): Promise<{ content: string; metadata: Record<string, any> }> {
    try {
      const workbook = xlsx.read(file, { type: 'buffer' });
      let content = '';
      
      workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const jsonData = xlsx.utils.sheet_to_json(sheet);
        content += `Sheet: ${sheetName}\n`;
        content += JSON.stringify(jsonData, null, 2) + '\n\n';
      });
      
      return {
        content,
        metadata: {
          sheets: workbook.SheetNames,
          numberOfSheets: workbook.SheetNames.length,
        },
      };
    } catch {
      return {
        content: '',
        metadata: {},
      };
    }
  }

  private parseTxt(file: Buffer): { content: string; metadata: Record<string, any> } {
    return {
      content: file.toString('utf-8'),
      metadata: {},
    };
  }

  private parseMd(file: Buffer): { content: string; metadata: Record<string, any> } {
    return {
      content: file.toString('utf-8'),
      metadata: {},
    };
  }

  private parseCsv(file: Buffer): { content: string; metadata: Record<string, any> } {
    try {
      const workbook = xlsx.read(file, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = xlsx.utils.sheet_to_json(sheet);
      
      return {
        content: JSON.stringify(jsonData, null, 2),
        metadata: {},
      };
    } catch {
      return {
        content: file.toString('utf-8'),
        metadata: {},
      };
    }
  }

  private parseJson(file: Buffer): { content: string; metadata: Record<string, any> } {
    try {
      const json = JSON.parse(file.toString('utf-8'));
      return {
        content: JSON.stringify(json, null, 2),
        metadata: {},
      };
    } catch {
      return {
        content: file.toString('utf-8'),
        metadata: {},
      };
    }
  }

  private async parsePptx(file: Buffer): Promise<{ content: string; metadata: Record<string, any> }> {
    return {
      content: '',
      metadata: {},
    };
  }
}
