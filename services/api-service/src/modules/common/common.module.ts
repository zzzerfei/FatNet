import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma.module';
import { MinioModule } from '../chat/minio.module';
import { FileParseService } from './file-parse.service';

@Module({
  imports: [PrismaModule, MinioModule],
  providers: [FileParseService],
  exports: [FileParseService],
})
export class CommonModule {}
