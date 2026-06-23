import { Injectable, Inject } from '@nestjs/common';
import { config } from '@fatnet/config';
import { LoggerService } from '@fatnet-service/logger';
import * as Minio from 'minio';

@Injectable()
export class MinioService {
  private client: Minio.Client | null = null;
  private bucket: string;

  constructor(@Inject(LoggerService) private readonly logger: LoggerService) {
    this.bucket = config.MINIO_BUCKET ?? 'fatnet';
    if (config.MINIO_ENDPOINT) {
      this.client = new Minio.Client({
        endPoint: config.MINIO_ENDPOINT,
        port: config.MINIO_PORT ?? 9000,
        useSSL: false,
        accessKey: config.MINIO_ACCESS_KEY ?? 'minioadmin',
        secretKey: config.MINIO_SECRET_KEY ?? 'minioadmin',
      });
      this.ensureBucket().catch((err) => {
        this.logger.warn('MinIO bucket init failed', { error: String(err) });
      });
      this.logger.info('MinIO client initialized', { endpoint: config.MINIO_ENDPOINT });
    } else {
      this.logger.warn('MinIO not configured (MINIO_ENDPOINT missing), uploads disabled');
    }
  }

  async upload(buffer: Buffer, name: string, contentType: string): Promise<string> {
    if (!this.client) throw new Error('MinIO not configured');

    const metaData = { 'Content-Type': contentType };
    await this.client.putObject(this.bucket, name, buffer, buffer.length, metaData);

    const endpoint = config.MINIO_ENDPOINT!;
    const port = config.MINIO_PORT ?? 9000;
    return `http://${endpoint}:${port}/${this.bucket}/${name}`;
  }

  async getSignedUrl(key: string, ttl: number = 3600): Promise<string> {
    if (!this.client) throw new Error('MinIO not configured');
    return this.client.presignedGetObject(this.bucket, key, ttl);
  }

  async download(key: string): Promise<Buffer> {
    if (!this.client) throw new Error('MinIO not configured');
    const stream = await this.client.getObject(this.bucket, key);
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }

  async delete(key: string): Promise<void> {
    if (!this.client) throw new Error('MinIO not configured');
    await this.client.removeObject(this.bucket, key);
  }

  /**
   * 根据 upload() 返回的 download URL 生成对应的签名 URL。
   * download URL 格式：http://host:port/{bucket}/{key}
   */
  async getSignedUrlFromUrl(downloadUrl: string, ttl: number = 3600): Promise<string> {
    if (!this.client) throw new Error('MinIO not configured');
    const urlObj = new URL(downloadUrl);
    const bucketPrefix = `/${this.bucket}/`;
    if (!urlObj.pathname.startsWith(bucketPrefix)) {
      throw new Error(`Invalid download URL (bucket mismatch): ${downloadUrl}`);
    }
    const key = urlObj.pathname.substring(bucketPrefix.length);
    return this.getSignedUrl(key, ttl);
  }

  private async ensureBucket(): Promise<void> {
    if (!this.client) return;
    const exists = await this.client.bucketExists(this.bucket);
    if (!exists) {
      await this.client.makeBucket(this.bucket, 'us-east-1');
      this.logger.info('MinIO bucket created', { bucket: this.bucket });
    }
  }
}
