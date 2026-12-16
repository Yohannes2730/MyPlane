import type { NotificationActionPayload } from '@myplane/shared';
import {
  ActivityStatus,
  PrismaClient,
  ReminderKind,
  ReminderStatus,
} from '@prisma/client';
import type { Job } from 'bullmq';
import type { NotificationDeliveryService } from '../jobs/delivery.service';

export interface ReminderJobData {
  reminderId: string;
  userId: string;
}

export async function processReminderJob(
  prisma: PrismaClient,
  deliveryService: NotificationDeliveryService,
  job: Job<ReminderJobData>,
): Promise<{ skipped?: string; delivered?: boolean }> {
  const { reminderId } = job.data;

  const reminder = await prisma.reminder.findUnique({
    where: { id: reminderId },
    include: {
      activity: {
        select: {
          id: true,
          title: true,
          status: true,
          startTime: true,
          scheduledDate: true,
          planId: true,
        },
      },
      plan: {
        select: {
          id: true,
          title: true,
          planningType: true,
          periodKey: true,
        },
      },
    },
  });

  if (!reminder) {
    return { skipped: 'reminder_deleted' };
  }

  if (reminder.status !== ReminderStatus.PENDING) {
    return { skipped: `status_${reminder.status}` };
  }

  // Verify planning type is still enabled (FR-009)
  const pref = await prisma.planningTypePreference.findUnique({
    where: {
      userId_planningType: {
        userId: reminder.userId,
        planningType: reminder.planningType,
      },
    },
    select: { enabled: true },
  });
  if (pref && !pref.enabled) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: ReminderStatus.CANCELLED, cancelledAt: new Date() },
    });
    return { skipped: 'planning_type_disabled' };
  }

  // Validate daily activity state before sending (FR-030, FR-031, Section 4)
  if (reminder.kind === ReminderKind.DAILY_ACTIVITY) {
    if (
      !reminder.activity ||
      reminder.activity.status !== ActivityStatus.PENDING
    ) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: ReminderStatus.CANCELLED, cancelledAt: new Date() },
      });
      return { skipped: 'activity_no_longer_pending' };
    }

    const actions: NotificationActionPayload[] = [
      {
        action: 'CONFIRM',
        labelKey: 'notifications.actions.confirm',
        targetUrl: `/plans/${reminder.activity.planId}`,
        activityId: reminder.activity.id,
      },
      {
        action: 'OPEN_ACTIVITY',
        labelKey: 'notifications.actions.openActivity',
        targetUrl: `/plans/${reminder.activity.planId}?activity=${reminder.activity.id}`,
        activityId: reminder.activity.id,
      },
      {
        action: 'MARK_COMPLETED',
        labelKey: 'notifications.actions.markCompleted',
        targetUrl: `/plans/${reminder.activity.planId}`,
        activityId: reminder.activity.id,
      },
    ];

    try {
      await deliveryService.deliver({
        userId: reminder.userId,
        reminderId: reminder.id,
        planId: reminder.activity.planId,
        activityId: reminder.activity.id,
        baseDedupeKey: reminder.dedupeKey,
        titleKey: 'reminder.daily_activity.title',
        bodyKey: 'reminder.daily_activity.body',
        params: {
          title: reminder.activity.title,
          startTime: reminder.activity.startTime ?? '',
          offset: reminder.offsetLabel,
        },
        actions,
      });

      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          status: ReminderStatus.SENT,
          sentAt: new Date(),
          attempts: job.attemptsMade + 1,
          lastError: null,
        },
      });
      return { delivered: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const isFinalAttempt =
        job.attemptsMade + 1 >= (job.opts.attempts ?? 4);
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          attempts: job.attemptsMade + 1,
          lastError: msg,
          ...(isFinalAttempt ? { status: ReminderStatus.FAILED } : {}),
        },
      });
      throw error;
    }
  }

  // Period reminder (WEEKLY, MONTHLY, ANNUAL): verify at least one plan still exists (FR-015, FR-016)
  const matchingPlans = await prisma.plan.findMany({
    where: {
      userId: reminder.userId,
      planningType: reminder.planningType,
      periodKey: reminder.periodKey ?? '',
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true, title: true },
  });

  if (matchingPlans.length === 0) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: ReminderStatus.CANCELLED, cancelledAt: new Date() },
    });
    return { skipped: 'no_plans_for_period' };
  }

  const keyPrefixMap: Record<Exclude<ReminderKind, 'DAILY_ACTIVITY'>, string> = {
    WEEKLY_PREP: 'reminder.weekly_prep',
    WEEKLY_START: 'reminder.weekly_start',
    MONTHLY_PREP: 'reminder.monthly_prep',
    MONTHLY_START: 'reminder.monthly_start',
    ANNUAL_PREP: 'reminder.annual_prep',
    ANNUAL_START: 'reminder.annual_start',
  };

  const prefix = keyPrefixMap[reminder.kind];
  const primaryPlan = matchingPlans[0];
  const targetUrl =
    matchingPlans.length === 1
      ? `/plans/${primaryPlan.id}`
      : `/plans?type=${reminder.planningType}&period=${encodeURIComponent(reminder.periodKey ?? '')}`;

  const actions: NotificationActionPayload[] = [
    {
      action: 'REVIEW_PLAN',
      labelKey: 'notifications.actions.reviewPlan',
      targetUrl,
      planId: primaryPlan.id,
    },
    {
      action: 'CONFIRM',
      labelKey: 'notifications.actions.confirm',
      targetUrl,
      planId: primaryPlan.id,
    },
  ];

  const humanOffset = reminder.offsetLabel
    .replace(/^prep_/, '')
    .replace(/mo$/, ' month')
    .replace(/d$/, ' day(s)');

  try {
    await deliveryService.deliver({
      userId: reminder.userId,
      reminderId: reminder.id,
      planId: primaryPlan.id,
      baseDedupeKey: reminder.dedupeKey,
      titleKey: `${prefix}.title`,
      bodyKey: `${prefix}.body`,
      params: {
        periodKey: reminder.periodKey ?? '',
        planCount: matchingPlans.length,
        offset: humanOffset,
      },
      actions,
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.SENT,
        sentAt: new Date(),
        attempts: job.attemptsMade + 1,
        lastError: null,
      },
    });
    return { delivered: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 4);
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        attempts: job.attemptsMade + 1,
        lastError: msg,
        ...(isFinalAttempt ? { status: ReminderStatus.FAILED } : {}),
      },
    });
    throw error;
  }
}
