import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminModule } from '../admin/admin.module';
import { ModelModule } from '../model/model.module';
import { InterviewService } from './interview.service';
import { InterviewController, InterviewDashboardController } from './interview.controller';
import { InterviewAdminController } from './interview-admin.controller';

@Module({
  imports: [AuthModule, AdminModule, ModelModule],
  controllers: [InterviewController, InterviewDashboardController, InterviewAdminController],
  providers: [InterviewService],
  exports: [InterviewService],
})
export class InterviewModule {}
