declare module "pdf-parse" {
  interface PDFInfo {
    Title?: string;
    Author?: string;
    Subject?: string;
    Keywords?: string;
    Producer?: string;
    Creator?: string;
    CreationDate?: string;
    ModDate?: string;
    [key: string]: unknown;
  }

  interface PDFMetadata {
    _metadata?: Record<string, unknown>;
    [key: string]: unknown;
  }

  interface LoadParameters {
    data: Buffer | ArrayBuffer | Uint8Array;
    password?: string;
    [key: string]: unknown;
  }

  interface TextResult {
    text: string;
    total: number;
    pages?: Array<{ text: string; num: number }>;
  }

  interface InfoResult {
    total: number;
    info?: PDFInfo;
    metadata?: PDFMetadata | null;
  }

  interface GetTextOptions {
    pageJoiner?: string;
    [key: string]: unknown;
  }

  export class PDFParse {
    constructor(options: LoadParameters);
    load(): Promise<void>;
    getText(options?: GetTextOptions): Promise<TextResult>;
    getInfo(): Promise<InfoResult>;
    destroy(): Promise<void>;
    
    static setWorker(workerPath: string): void;
  }
}
