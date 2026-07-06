import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));
  
  const port = process.env.AGENT_SERVICE_PORT || 4003;
  await app.listen(port);
  console.log(`Agent Service running on http://localhost:${port}`);
}

bootstrap();
