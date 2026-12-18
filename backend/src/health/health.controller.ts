import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/auth.decorator';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get()
  async check() {
    const [db, redis] = await Promise.all([
      this.prisma.$queryRaw`SELECT 1`.then(() => 'up').catch(() => 'down'),
      this.redis.ping().then((connected) => (connected ? 'up' : 'down')),
    ]);

    return {
      status: db === 'up' && redis === 'up' ? 'ok' : 'degraded',
      services: { db, redis },
      timestamp: new Date().toISOString(),
    };
  }
}
