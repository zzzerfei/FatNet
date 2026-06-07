import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { AuthModule } from '../auth/auth.module';
import { ModelModule } from '../model/model.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [PrismaModule, AuthModule, ModelModule],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
