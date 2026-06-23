import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { MinioService } from './minio.service';

@Module({
  imports: [PrismaModule],
  providers: [MinioService],
  exports: [MinioService],
})
export class MinioModule {}
