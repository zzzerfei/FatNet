import { Injectable, Inject } from '@nestjs/common';
import { ServiceClient } from '@fatnet-service/http-client';
import { config } from '@fatnet/config';
import { LoggerService } from '@fatnet-service/logger';
import { MinioService } from '../chat/minio.service';

const aiParseClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 120000,
});

export interface ParsedFileResult {
  text: string;
  truncated: boolean;
  originalLength: number;
}

export interface ParseFileOptions {
  /** 最大字符数，超出截断。默认不截断 */
  maxLength?: number;
  /** 文件类型短名 (pdf/docx/txt/png/jpg) 或 MIME type */
  fileType: string;
}

@Injectable()
export class FileParseService {
  constructor(
    @Inject(LoggerService) private readonly logger: LoggerService,
    @Inject(MinioService) private readonly minioService: MinioService,
  ) {}

  /**
   * 从 Buffer 解析文件文本
   */
  async parseFromBuffer(buffer: Buffer, options: ParseFileOptions): Promise<ParsedFileResult> {
    const fileType = this.normalizeFileType(options.fileType);
    const result = await aiParseClient.post<{ text: string }>('/parse-file', {
      file_base64: buffer.toString('base64'),
      file_type: fileType,
    });

    return this.applyTruncation(result?.text || '', options.maxLength);
  }

  /**
   * 从 MinIO URL 解析文件文本
   */
  async parseFromUrl(fileUrl: string, options: ParseFileOptions): Promise<ParsedFileResult> {
    const signedUrl = await this.minioService.getSignedUrlFromUrl(fileUrl);
    const result = await aiParseClient.post<{ text: string }>('/parse-file', {
      file_url: signedUrl,
      file_type: options.fileType,
    });

    return this.applyTruncation(result?.text || '', options.maxLength);
  }

  /**
   * 自动判断来源：有 Buffer 用 base64，否则用 URL
   */
  async parse(
    buffer: Buffer | undefined,
    fileUrl: string,
    options: ParseFileOptions,
  ): Promise<ParsedFileResult> {
    if (buffer) {
      return this.parseFromBuffer(buffer, options);
    }
    return this.parseFromUrl(fileUrl, options);
  }

  private applyTruncation(text: string, maxLength?: number): ParsedFileResult {
    const originalLength = text.length;
    if (maxLength && text.length > maxLength) {
      this.logger.info('Parsed text truncated', { originalLength, maxLength });
      return { text: text.slice(0, maxLength), truncated: true, originalLength };
    }
    return { text, truncated: false, originalLength };
  }

  private normalizeFileType(fileType: string): string {
    const shortToMime: Record<string, string> = {
      pdf: 'application/pdf',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      txt: 'text/plain',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
    };
    return shortToMime[fileType.toLowerCase()] || fileType;
  }
}
