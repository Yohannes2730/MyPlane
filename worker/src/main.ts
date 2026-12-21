import * as fs from 'node:fs';
import { BULLMQ_QUEUES } from '@myplane/shared';
import { PrismaClient } from '@prisma/client';
import { Queue, Worker } from 'bullmq';
import { loadWorkerEnv } from './config/env';
import { NotificationDeliveryService } from './jobs/delivery.service';
import {
  processActivityDeadlineJob,
  type ActivityDeadlineJobData,
} from './processors/activity-deadlines.processor';
import {
  processReminderJob,
  type ReminderJobData,
} from './processors/reminders.processor';
import { buildRedisConnection } from './queues/queues';
import {
  RECONCILE_INTERVAL_MS,
  reconcileDueWork,
} from './schedulers/reconciliation.scheduler';

async function bootstrap() {
  const env = loadWorkerEnv();
  const prisma = new PrismaClient();
  await prisma.$connect();

  const connection = buildRedisConnection(env);
  const deliveryService = new NotificationDeliveryService(prisma, env);

  const remindersQueue = new Queue<ReminderJobData>(BULLMQ_QUEUES.REMINDERS, {
    connection,
  });
  const deadlinesQueue = new Queue<ActivityDeadlineJobData>(
    BULLMQ_QUEUES.ACTIVITY_DEADLINES,
    { connection },
  );

  const remindersWorker = new Worker<ReminderJobData>(
    BULLMQ_QUEUES.REMINDERS,
    async (job) => processReminderJob(prisma, deliveryService, job),
    { connection, concurrency: 5 },
  );

  const deadlinesWorker = new Worker<ActivityDeadlineJobData>(
    BULLMQ_QUEUES.ACTIVITY_DEADLINES,
    async (job) => processActivityDeadlineJob(prisma, deliveryService, job),
    { connection, concurrency: 5 },
  );

  remindersWorker.on('failed', (job, err) => {
    console.error(
      `[Worker] Reminder job ${job?.id ?? 'unknown'} failed (attempt ${job?.attemptsMade ?? 0}): ${err.message}`,
    );
  });

  deadlinesWorker.on('failed', (job, err) => {
    console.error(
      `[Worker] Deadline job ${job?.id ?? 'unknown'} failed (attempt ${job?.attemptsMade ?? 0}): ${err.message}`,
    );
  });

  const heartbeatPath = '/tmp/worker-heartbeat';
  const touchHeartbeat = () => {
    try {
      fs.writeFileSync(heartbeatPath, String(Date.now()));
    } catch {
      // ignore non-fatal heartbeat write issues
    }
  };

  // Initial reconciliation + periodic sweep
  await reconcileDueWork(prisma, remindersQueue, deadlinesQueue);
  touchHeartbeat();
  const timer = setInterval(() => {
    void reconcileDueWork(prisma, remindersQueue, deadlinesQueue)
      .then(() => touchHeartbeat())
      .catch((err) => {
        console.error('[Worker] Reconciliation error:', err);
      });
  }, RECONCILE_INTERVAL_MS);

  console.log('[Worker] MyPlane BullMQ worker started and listening');

  const shutdown = async (signal: string) => {
    console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
    clearInterval(timer);
    await Promise.all([
      remindersWorker.close(),
      deadlinesWorker.close(),
      remindersQueue.close(),
      deadlinesQueue.close(),
    ]);
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap().catch((error) => {
  console.error('[Worker] Fatal startup error:', error);
  process.exit(1);
});
