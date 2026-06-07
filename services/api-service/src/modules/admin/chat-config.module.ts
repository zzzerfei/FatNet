import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PromptModule } from '../prompt/prompt.module';
import { AdminModule } from './admin.module';
import { ChatConfigController } from './chat-config.controller';
import { ChatConfigService } from './chat-config.service';

@Module({
  imports: [AuthModule, PromptModule, forwardRef(() => AdminModule)],
  controllers: [ChatConfigController],
  providers: [ChatConfigService],
  exports: [ChatConfigService],
})
export class ChatConfigModule {}
