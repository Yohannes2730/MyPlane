import type { ConnectionOptions } from 'bullmq';
import type { WorkerEnv } from '../config/env';

export function buildRedisConnection(env: WorkerEnv): ConnectionOptions {
  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
  };
}
