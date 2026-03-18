import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as cors from 'cors';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cors({
    origin: '*', // restrict in prod
    methods: '*',
    allowedHeaders: '*',
  }));

  app.useGlobalPipes(new ValidationPipe());

  await app.listen(8000);
}
bootstrap();