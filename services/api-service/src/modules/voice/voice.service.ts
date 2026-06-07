import { Injectable, Inject, ServiceUnavailableException, BadRequestException } from '@nestjs/common';
import { LoggerService } from '@fatnet-service/logger';
import type { IAsrAdapter } from './adapters/asr.adapter';
import type { ITtsAdapter } from './adapters/tts.adapter';

@Injectable()
export class VoiceService {
  constructor(
    @Inject('IAsrAdapter') private readonly asr: IAsrAdapter,
    @Inject('ITtsAdapter') private readonly tts: ITtsAdapter,
    @Inject(LoggerService) private readonly logger: LoggerService,
  ) {}

  async speechToText(audioBase64: string, format: string): Promise<{ text: string; duration: number }> {
    if (!audioBase64) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '音频数据不能为空',
      });
    }

    try {
      return await this.asr.recognize(audioBase64, format);
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      this.logger.warn('ASR failed', { error: message });

      if (err instanceof ServiceUnavailableException || err instanceof BadRequestException) {
        throw err;
      }

      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: '语音识别服务暂不可用，请稍后重试',
      });
    }
  }

  async textToSpeech(
    text: string,
    voiceType?: number,
    speed?: number,
  ): Promise<Buffer> {
    if (!text?.trim()) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '文本不能为空',
      });
    }

    const trimmed = text.trim();

    try {
      this.logger.info('TTS synthesis requested', { textLength: trimmed.length });
      return await this.tts.synthesize(trimmed, voiceType, speed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      this.logger.warn('TTS failed', { error: message });

      if (err instanceof ServiceUnavailableException || err instanceof BadRequestException) {
        throw err;
      }

      throw new ServiceUnavailableException({
        code: 'SERVICE_UNAVAILABLE',
        message: '语音合成服务暂不可用，请稍后重试',
      });
    }
  }

  async ttsHealthCheck(): Promise<boolean> {
    try {
      return await this.tts.healthCheck();
    } catch {
      return false;
    }
  }
}
