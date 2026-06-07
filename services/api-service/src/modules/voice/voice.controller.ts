import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { VoiceService } from './voice.service';

@Controller('chat/speech')
@UseGuards(AuthGuard)
export class VoiceController {
  constructor(
    @Inject(VoiceService) private readonly voiceService: VoiceService,
  ) {}

  @Post('stt')
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  async speechToText(
    @Body() body: { audio: string; format: string },
  ) {
    if (!body.audio) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '缺少音频数据',
      });
    }

    const result = await this.voiceService.speechToText(body.audio, body.format || 'wav');
    return { success: true, data: result };
  }

  @Post('tts')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  async textToSpeech(
    @Body() body: { text: string; voiceType?: number; speed?: number },
    @Res() res: Response,
  ) {
    if (!body.text?.trim()) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: '请输入文本',
      });
    }

    const audioBuffer = await this.voiceService.textToSpeech(
      body.text,
      body.voiceType,
      body.speed,
    );

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', audioBuffer.length);
    res.send(audioBuffer);
  }
}
