import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { AuthModule } from '../auth/auth.module';
import { VoiceController } from './voice.controller';
import { VoiceService } from './voice.service';
import { TencentAsrAdapter } from './adapters/tencent-asr.adapter';
import { TencentTtsAdapter } from './adapters/tencent-tts.adapter';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [VoiceController],
  providers: [
    VoiceService,
    { provide: 'IAsrAdapter', useClass: TencentAsrAdapter },
    { provide: 'ITtsAdapter', useClass: TencentTtsAdapter },
  ],
  exports: [VoiceService],
})
export class VoiceModule {}
