declare module 'pdf-parse' {
  interface PdfInfo {
    Title?: string;
    Author?: string;
    Subject?: string;
    Keywords?: string;
    Creator?: string;
    Producer?: string;
    CreationDate?: string;
    ModDate?: string;
  }

  interface PdfParseResult {
    text: string;
    info: PdfInfo;
    metadata: PdfInfo;
  }

  function pdfParse(buffer: Buffer): Promise<PdfParseResult>;

  export = pdfParse;
}
