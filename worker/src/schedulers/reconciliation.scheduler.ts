import { BULLMQ_QUEUES } from '@myplane/shared';
import {
  ActivityStatus,
  PrismaClient,
  ReminderStatus,
} from '@prisma/client';
import { Queue } from 'bullmq';

/**
 * Safety-net reconciliation scheduler (NFR-002, NFR-004):
 * Runs periodically to catch any overdue activities or due pending reminders
 * that may have missed a queue trigger across restarts.
 */
export async function reconcileDueWork(
  prisma: PrismaClient,
  remindersQueue: Queue,
  deadlinesQueue: Queue,
): Promise<void> {
  const now = new Date();

  // 1. Overdue uncompleted activities -> enqueue immediate deadline evaluation
  const overdueActivities = await prisma.activity.findMany({
    where: {
      status: {
        in: [
          ActivityStatus.PENDING,
          ActivityStatus.CONFIRMED,
          ActivityStatus.IN_PROGRESS,
        ],
      },
      deadlineAt: { lte: now },
    },
    select: { id: true, userId: true, deadlineAt: true },
    take: 100,
  });

  for (const act of overdueActivities) {
    const jobId = `deadline__${act.id}__${act.deadlineAt.getTime()}`;
    await deadlinesQueue.add(
      'evaluate-activity-deadline',
      {
        activityId: act.id,
        userId: act.userId,
        deadlineAtIso: act.deadlineAt.toISOString(),
      },
      {
        jobId,
        delay: 0,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    );
  }

  // 2. Due pending reminders -> enqueue immediate reminder delivery
  const dueReminders = await prisma.reminder.findMany({
    where: {
      status: ReminderStatus.PENDING,
      scheduledFor: { lte: now },
    },
    select: {
      id: true,
      userId: true,
      dedupeKey: true,
      scheduledFor: true,
      bullJobId: true,
    },
    take: 100,
  });

  for (const rem of dueReminders) {
    // Reuse the canonical bullJobId assigned by the API to prevent duplicate jobs
    const jobId = rem.bullJobId || `rem__${rem.dedupeKey.replace(/:/g, '__')}`;
    await remindersQueue.add(
      'send-reminder',
      { reminderId: rem.id, userId: rem.userId },
      {
        jobId,
        delay: 0,
        attempts: 4,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    );
  }
}

export const RECONCILE_INTERVAL_MS = 30_000;
export { BULLMQ_QUEUES };
