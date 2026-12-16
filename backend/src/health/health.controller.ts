import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Public } from '../common/decorators/auth.decorator';
import { PrismaService } from '../database/prisma.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get()
  async check() {
    let db = 'down';
    let redis = 'down';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }

    const client = new Redis({
      host: this.config.get<string>('REDIS_HOST') ?? '127.0.0.1',
      port: this.config.get<number>('REDIS_PORT') ?? 6379,
      password: this.config.get<string>('REDIS_PASSWORD') || undefined,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
    });

    try {
      await client.connect();
      const pong = await client.ping();
      if (pong === 'PONG') {
        redis = 'up';
      }
    } catch {
      redis = 'down';
    } finally {
      client.disconnect();
    }

    return {
      status: db === 'up' && redis === 'up' ? 'ok' : 'degraded',
      services: { db, redis },
      timestamp: new Date().toISOString(),
    };
  }
}
