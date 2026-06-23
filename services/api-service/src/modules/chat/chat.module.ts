import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { AuthModule } from '../auth/auth.module';
import { ModelModule } from '../model/model.module';
import { PromptModule } from '../prompt/prompt.module';
import { ChatConfigModule } from '../admin/chat-config.module';
import { CommonModule } from '../common/common.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { MinioModule } from './minio.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ModelModule,
    PromptModule,
    ChatConfigModule,
    MinioModule,
    CommonModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService, MinioModule],
})
export class ChatModule {}
