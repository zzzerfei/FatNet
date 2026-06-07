import { Module } from '@nestjs/common';
import { PublicController } from './public.controller';
import { HomepageService } from './homepage.service';

@Module({
  controllers: [PublicController],
  providers: [HomepageService],
})
export class PublicModule {}
