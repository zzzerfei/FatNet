import { Module, forwardRef } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';
import { AuthModule } from '../auth/auth.module';
import { PromptModule } from '../prompt/prompt.module';
import { ChatConfigModule } from './chat-config.module';

@Module({
  imports: [AuthModule, PromptModule, forwardRef(() => ChatConfigModule)],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard],
})
export class AdminModule {}