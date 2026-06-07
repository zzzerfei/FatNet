import { Injectable, Inject } from '@nestjs/common';
import { config } from '@fatnet/config';
import { LoggerService } from '@fatnet-service/logger';
import type { IAsrAdapter } from './asr.adapter';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tencentcloud = require('tencentcloud-sdk-nodejs-asr');
const AsrClient = tencentcloud.asr.v20190614.Client;

interface AsrResult {
  Result?: string;
  AudioDuration?: number;
  RequestId?: string;
}

@Injectable()
export class TencentAsrAdapter implements IAsrAdapter {
  private client: InstanceType<typeof AsrClient> | null = null;

  constructor(@Inject(LoggerService) private readonly logger: LoggerService) {
    if (config.TENCENT_SECRET_ID && config.TENCENT_SECRET_KEY) {
      this.client = new AsrClient({
        credential: {
          secretId: config.TENCENT_SECRET_ID,
          secretKey: config.TENCENT_SECRET_KEY,
        },
        region: 'ap-guangzhou',
        profile: {},
      });
      this.logger.info('TencentAsrAdapter initialized');
    } else {
      this.logger.warn('TencentAsrAdapter: TENCENT_SECRET_ID or TENCENT_SECRET_KEY not configured');
    }
  }

  async recognize(
    audioBase64: string,
    format: string,
  ): Promise<{ text: string; duration: number }> {
    if (!this.client) {
      throw new Error('ASR client not configured');
    }

    // SourceType=1 表示语音数据（post body），Data 传 base64 字符串
    const rawBuffer = Buffer.from(audioBase64, 'base64');

    const result = (await this.client.SentenceRecognition({
      EngSerViceType: '16k_zh',
      VoiceFormat: format,
      SourceType: 1,
      Data: audioBase64,
      DataLen: rawBuffer.length,
    })) as AsrResult;

    this.logger.info('ASR recognition completed', {
      duration: result.AudioDuration,
      requestId: result.RequestId,
    });

    return {
      text: result.Result || '',
      duration: (result.AudioDuration ?? 0) / 1000,
    };
  }

  async healthCheck(): Promise<boolean> {
    return this.client !== null;
  }
}
