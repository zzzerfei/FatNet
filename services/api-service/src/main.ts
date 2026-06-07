import 'reflect-metadata';
import { NestFactory, Reflector } from '@nestjs/core';
import { json, urlencoded } from 'express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { AuthGuard } from './modules/auth/auth.guard';
import { AuthService } from './modules/auth/auth.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggerService } from '@fatnet-service/logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const logger = new LoggerService('Bootstrap');
  app.setGlobalPrefix('api');
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));
  app.use(cookieParser());

  app.useGlobalFilters(new AllExceptionsFilter());

  const reflector = app.get(Reflector);
  const authService = app.get(AuthService);
  app.useGlobalGuards(new AuthGuard(authService, reflector));

  await app.listen(3001);
  logger.info('Application started', { port: 3001 });
}

bootstrap();
