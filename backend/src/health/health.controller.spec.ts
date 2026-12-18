jest.mock('../redis/redis.service', () => ({
  RedisService: class RedisService {},
}));

import { PrismaService } from '../database/prisma.service';
import type { RedisService } from '../redis/redis.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports status from database and shared Redis health checks', async () => {
    const databaseCheck = jest.fn().mockResolvedValue([{ ok: 1 }]);
    const redisPing = jest.fn().mockResolvedValue(true);
    const prisma = {
      $queryRaw: databaseCheck,
    } as unknown as PrismaService;
    const redis = {
      ping: redisPing,
    } as unknown as RedisService;
    const controller = new HealthController(prisma, redis);

    await expect(controller.check()).resolves.toMatchObject({
      status: 'ok',
      services: { db: 'up', redis: 'up' },
    });
    expect(databaseCheck).toHaveBeenCalledTimes(1);
    expect(redisPing).toHaveBeenCalledTimes(1);
  });
});
