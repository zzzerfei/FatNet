import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { AuthModule } from '../auth/auth.module';
import { ModelModule } from '../model/model.module';
import { PromptModule } from '../prompt/prompt.module';
import { ChatConfigModule } from '../admin/chat-config.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { MinioService } from './minio.service';

@Module({
  imports: [PrismaModule, AuthModule, ModelModule, PromptModule, ChatConfigModule],
  controllers: [ChatController],
  providers: [ChatService, MinioService],
  exports: [ChatService, MinioService],
})
export class ChatModule {}
