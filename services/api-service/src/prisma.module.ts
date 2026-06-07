import { Module, Global } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { LoggerService } from '@fatnet-service/logger';

@Global()
@Module({
  providers: [PrismaService, LoggerService],
  exports: [PrismaService, LoggerService],
})
export class PrismaModule {}
