import type { NotificationActionPayload } from '@myplane/shared';
import { ActivityStatus, PrismaClient, ReminderStatus } from '@prisma/client';
import type { Job } from 'bullmq';
import type { NotificationDeliveryService } from '../jobs/delivery.service';

export interface ActivityDeadlineJobData {
  activityId: string;
  userId: string;
  deadlineAtIso: string;
}

export async function processActivityDeadlineJob(
  prisma: PrismaClient,
  deliveryService: NotificationDeliveryService,
  job: Job<ActivityDeadlineJobData>,
): Promise<{ skipped?: string; markedMissed?: boolean }> {
  const { activityId } = job.data;

  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    select: {
      id: true,
      userId: true,
      planId: true,
      title: true,
      status: true,
      deadlineAt: true,
    },
  });

  if (!activity) {
    return { skipped: 'activity_deleted' };
  }

  // FR-025: Completed or Cancelled activities must never be auto-marked Missed
  const isActive =
    activity.status === ActivityStatus.PENDING ||
    activity.status === ActivityStatus.CONFIRMED ||
    activity.status === ActivityStatus.IN_PROGRESS;
  const alreadyMissed = activity.status === ActivityStatus.MISSED;
  if (!isActive && !alreadyMissed) {
    return { skipped: `status_${activity.status}` };
  }

  if (!alreadyMissed && Date.now() < activity.deadlineAt.getTime()) {
    return { skipped: 'deadline_not_yet_reached' };
  }

  const now = new Date();
  let shouldDeliverMissedNotification = alreadyMissed;
  if (isActive) {
    const updatedCount = await prisma.$transaction(async (tx) => {
      const res = await tx.activity.updateMany({
        where: {
          id: activity.id,
          status: {
            in: [
              ActivityStatus.PENDING,
              ActivityStatus.CONFIRMED,
              ActivityStatus.IN_PROGRESS,
            ],
          },
          deadlineAt: { lte: now },
        },
        data: {
          status: ActivityStatus.MISSED,
          missedAt: now,
        },
      });

      if (res.count > 0) {
        await tx.reminder.updateMany({
          where: {
            activityId: activity.id,
            status: ReminderStatus.PENDING,
          },
          data: {
            status: ReminderStatus.CANCELLED,
            cancelledAt: now,
          },
        });
      }

      return res.count;
    });

    if (updatedCount > 0) {
      shouldDeliverMissedNotification = true;
    } else {
      const latest = await prisma.activity.findUnique({
        where: { id: activity.id },
        select: { status: true },
      });
      shouldDeliverMissedNotification =
        latest?.status === ActivityStatus.MISSED;
    }
  }

  if (!shouldDeliverMissedNotification) {
    return { skipped: 'activity_no_longer_eligible' };
  }

  const actions: NotificationActionPayload[] = [
    {
      action: 'OPEN_ACTIVITY',
      labelKey: 'notifications.actions.openActivity',
      targetUrl: `/plans/${activity.planId}?activity=${activity.id}`,
      activityId: activity.id,
    },
    {
      action: 'MARK_COMPLETED',
      labelKey: 'notifications.actions.markCompleted',
      targetUrl: `/plans/${activity.planId}`,
      activityId: activity.id,
    },
  ];

  await deliveryService.deliver({
    userId: activity.userId,
    planId: activity.planId,
    activityId: activity.id,
    baseDedupeKey: `missed:${activity.id}:${activity.deadlineAt.toISOString()}`,
    titleKey: 'activity.missed.title',
    bodyKey: 'activity.missed.body',
    params: { title: activity.title },
    actions,
  });

  return { markedMissed: true };
}
