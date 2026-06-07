import { Injectable, Inject } from '@nestjs/common';
import crypto from 'crypto';
import { config } from '@fatnet/config';
import { LoggerService } from '@fatnet-service/logger';
import type { ITtsAdapter } from './tts.adapter';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tencentcloud = require('tencentcloud-sdk-nodejs-tts');
const TtsClient = tencentcloud.tts.v20190823.Client;

const MAX_TEXT_LENGTH = 150;

interface TtsResult {
  Audio?: string;
  RequestId?: string;
}

@Injectable()
export class TencentTtsAdapter implements ITtsAdapter {
  private client: InstanceType<typeof TtsClient> | null = null;

  constructor(@Inject(LoggerService) private readonly logger: LoggerService) {
    if (config.TENCENT_SECRET_ID && config.TENCENT_SECRET_KEY) {
      this.client = new TtsClient({
        credential: {
          secretId: config.TENCENT_SECRET_ID,
          secretKey: config.TENCENT_SECRET_KEY,
        },
        region: 'ap-guangzhou',
        profile: {},
      });
      this.logger.info('TencentTtsAdapter initialized');
    } else {
      this.logger.warn('TencentTtsAdapter: TENCENT_SECRET_ID or TENCENT_SECRET_KEY not configured');
    }
  }

  async synthesize(
    text: string,
    voiceType: number = 1001,
    speed: number = 0,
  ): Promise<Buffer> {
    if (!this.client) {
      throw new Error('TTS client not configured');
    }

    const segments = this.splitText(text, MAX_TEXT_LENGTH);
    this.logger.info('TTS synthesis starting', { segmentCount: segments.length, textLength: text.length });

    const audioBuffers: Buffer[] = [];

    for (let i = 0; i < segments.length; i++) {
      const result = (await this.client.TextToVoice({
        Text: segments[i],
        SessionId: crypto.randomUUID(),
        VoiceType: voiceType,
        Codec: 'wav',
        Speed: speed,
        Volume: 0,
        PrimaryLanguage: 1,
      })) as TtsResult;

      if (result.Audio) {
        audioBuffers.push(Buffer.from(result.Audio, 'base64'));
      }
    }

    if (segments.length === 1) {
      return audioBuffers[0];
    }

    return this.concatWav(audioBuffers);
  }

  async healthCheck(): Promise<boolean> {
    return this.client !== null;
  }

  private splitText(text: string, maxLength: number): string[] {
    const segments: string[] = [];
    let current = '';

    const sentences = text.split(/(?<=[。，！？\n])/);
    for (const sentence of sentences) {
      if (current.length + sentence.length > maxLength && current.length > 0) {
        segments.push(current.trim());
        current = sentence;
      } else {
        current += sentence;
      }
    }
    if (current.trim()) {
      segments.push(current.trim());
    }

    return segments.length > 0 ? segments : [text];
  }

  private concatWav(buffers: Buffer[]): Buffer {
    if (buffers.length === 0) return Buffer.alloc(0);
    if (buffers.length === 1) return buffers[0];

    const header = buffers[0].subarray(0, 44);
    const dataParts = buffers.map((b) => b.subarray(44));
    const totalDataLen = dataParts.reduce((sum, d) => sum + d.length, 0);

    const result = Buffer.alloc(44 + totalDataLen);
    header.copy(result, 0, 0, 44);
    result.writeUInt32LE(36 + totalDataLen, 4);
    result.writeUInt32LE(totalDataLen, 40);

    let offset = 44;
    for (const data of dataParts) {
      data.copy(result, offset);
      offset += data.length;
    }

    return result;
  }
}
