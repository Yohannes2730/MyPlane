import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { AuthService } from './auth/auth.service';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      trustProxy: true,
    }),
  );

  const config = app.get(ConfigService);
  const authService = app.get(AuthService);

  const corsOrigin =
    config.get<string>('CORS_ORIGIN') ?? 'http://localhost:3000';
  const allowedOrigins = corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new AllExceptionsFilter());

  // Mount Better Auth handler directly on Fastify to support all /api/auth/* routes reliably
  const fastify = app.getHttpAdapter().getInstance();
  fastify.all(
    '/api/auth/*',
    async (
      request: Parameters<AuthService['handleFastifyRequest']>[0],
      reply: Parameters<AuthService['handleFastifyRequest']>[1],
    ) => {
      return authService.handleFastifyRequest(request, reply);
    },
  );

  app.enableShutdownHooks();

  const port = config.get<number>('API_PORT') ?? 3001;
  await app.listen(port, '0.0.0.0');
  logger.log(`MyPlane API listening on http://0.0.0.0:${port}`);
}

void bootstrap();
