import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { BULLMQ_QUEUES } from '@myplane/shared';
import { ActivityStatus, PlanningType, ReminderStatus } from '@prisma/client';
import type { Queue } from 'bullmq';
import { resolveActivityInstants } from '../common/utils/timezone.util';
import { PrismaService } from '../database/prisma.service';
import {
  computeDailyActivityReminderSlots,
  computePeriodReminderSlots,
  type ReminderProfileConfig,
} from './reminder-calculator';

export interface ReminderJobPayload {
  reminderId: string;
  userId: string;
}

export interface ActivityDeadlineJobPayload {
  activityId: string;
  userId: string;
  deadlineAtIso: string;
}

function toBullJobId(raw: string): string {
  return raw.replace(/:/g, '__');
}

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(BULLMQ_QUEUES.REMINDERS)
    private readonly remindersQueue: Queue<ReminderJobPayload>,
    @InjectQueue(BULLMQ_QUEUES.ACTIVITY_DEADLINES)
    private readonly deadlinesQueue: Queue<ActivityDeadlineJobPayload>,
  ) {}

  private async safeRemoveJob(
    queue: Queue,
    jobId: string | null | undefined,
  ): Promise<void> {
    if (!jobId) return;
    try {
      const job = await queue.getJob(jobId);
      if (job) {
        await job.remove();
      }
    } catch (error) {
      this.logger.warn(
        `Failed to remove BullMQ job ${jobId}: ${String(error)}`,
      );
    }
  }

  private async getUserProfileConfig(
    userId: string,
  ): Promise<ReminderProfileConfig | null> {
    return this.prisma.userProfile.findUnique({
      where: { userId },
      select: {
        timezone: true,
        dailyRemindersEnabled: true,
        dailyReminderMinutes: true,
        weeklyRemindersEnabled: true,
        weeklyPrepTime: true,
        weeklyStartTime: true,
        monthlyRemindersEnabled: true,
        monthlyPrepDays: true,
        monthlyPrepTime: true,
        monthlyStartTime: true,
        annualRemindersEnabled: true,
        annualPrepMonths: true,
        annualPrepDays: true,
        annualPrepTime: true,
        annualStartTime: true,
      },
    });
  }

  private async isPlanningTypeEnabled(
    userId: string,
    planningType: PlanningType,
  ): Promise<boolean> {
    const pref = await this.prisma.planningTypePreference.findUnique({
      where: { userId_planningType: { userId, planningType } },
      select: { enabled: true },
    });
    return pref?.enabled ?? true;
  }

  async cancelRemindersByWhere(where: {
    userId?: string;
    activityId?: string;
    planId?: string;
    planningType?: PlanningType;
    periodKey?: string;
  }): Promise<void> {
    const pending = await this.prisma.reminder.findMany({
      where: {
        ...where,
        status: ReminderStatus.PENDING,
      },
      select: { id: true, bullJobId: true },
    });

    if (pending.length === 0) return;

    await this.prisma.reminder.updateMany({
      where: { id: { in: pending.map((r) => r.id) } },
      data: {
        status: ReminderStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    await Promise.all(
      pending.map((r) => this.safeRemoveJob(this.remindersQueue, r.bullJobId)),
    );
  }

  async cancelActivityDeadline(
    activityId: string,
    deadlineAt?: Date,
  ): Promise<void> {
    if (deadlineAt) {
      await this.safeRemoveJob(
        this.deadlinesQueue,
        toBullJobId(`deadline__${activityId}__${deadlineAt.getTime()}`),
      );
    }
    // Also scan waiting/delayed jobs matching this activity prefix if needed
    try {
      const jobs = await this.deadlinesQueue.getJobs(['delayed', 'waiting']);
      for (const job of jobs) {
        if (job.data?.activityId === activityId && job.id) {
          await job.remove();
        }
      }
    } catch {
      // Non-fatal cleanup fallback
    }
  }

  async syncActivityRemindersAndDeadline(activityId: string): Promise<void> {
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      include: {
        plan: { select: { id: true, planningType: true } },
      },
    });

    if (!activity) return;

    // Cancel all existing pending reminders for this activity before re-evaluating
    await this.cancelRemindersByWhere({ activityId: activity.id });
    await this.cancelActivityDeadline(activity.id);

    const activeStatuses: ActivityStatus[] = [
      ActivityStatus.PENDING,
      ActivityStatus.CONFIRMED,
      ActivityStatus.IN_PROGRESS,
    ];

    if (!activeStatuses.includes(activity.status)) {
      return;
    }

    // Schedule Missed-deadline job (FR-023, FR-024, FR-025)
    const deadlineDelay = Math.max(
      0,
      activity.deadlineAt.getTime() - Date.now(),
    );
    const deadlineJobId = toBullJobId(
      `deadline__${activity.id}__${activity.deadlineAt.getTime()}`,
    );
    // Ensure a retained completed/failed job with the same ID does not block re-scheduling
    await this.safeRemoveJob(this.deadlinesQueue, deadlineJobId);
    await this.deadlinesQueue.add(
      'evaluate-activity-deadline',
      {
        activityId: activity.id,
        userId: activity.userId,
        deadlineAtIso: activity.deadlineAt.toISOString(),
      },
      {
        jobId: deadlineJobId,
        delay: deadlineDelay,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    );

    // Only PENDING activities receive pre-start reminders (FR-030: confirming cancels later reminders)
    if (activity.status !== ActivityStatus.PENDING) {
      return;
    }

    const typeEnabled = await this.isPlanningTypeEnabled(
      activity.userId,
      activity.plan.planningType,
    );
    if (!typeEnabled) {
      return;
    }

    const profile = await this.getUserProfileConfig(activity.userId);
    if (!profile) return;

    const slots = computeDailyActivityReminderSlots({
      userId: activity.userId,
      activityId: activity.id,
      scheduledDate: activity.scheduledDate,
      startTime: activity.startTime,
      remindersEnabled: activity.remindersEnabled,
      activityReminderMinutes: activity.reminderMinutes,
      profile,
    });

    for (const slot of slots) {
      const bullJobId = toBullJobId(`rem__${slot.dedupeKey}`);
      const existing = await this.prisma.reminder.findUnique({
        where: { dedupeKey: slot.dedupeKey },
      });

      if (existing && existing.status === ReminderStatus.SENT) {
        continue; // Never resend an already sent reminder
      }

      const reminder = existing
        ? await this.prisma.reminder.update({
            where: { id: existing.id },
            data: {
              planId: activity.planId,
              activityId: activity.id,
              scheduledFor: slot.scheduledFor,
              localWallTime: slot.localWallTime,
              timezone: slot.timezone,
              status: ReminderStatus.PENDING,
              cancelledAt: null,
              bullJobId,
            },
          })
        : await this.prisma.reminder.create({
            data: {
              userId: activity.userId,
              kind: slot.kind,
              planningType: activity.plan.planningType,
              periodKey: slot.periodKey,
              planId: activity.planId,
              activityId: activity.id,
              offsetLabel: slot.offsetLabel,
              scheduledFor: slot.scheduledFor,
              localWallTime: slot.localWallTime,
              timezone: slot.timezone,
              status: ReminderStatus.PENDING,
              dedupeKey: slot.dedupeKey,
              bullJobId,
            },
          });

      const delay = Math.max(0, slot.scheduledFor.getTime() - Date.now());
      await this.safeRemoveJob(this.remindersQueue, bullJobId);
      await this.remindersQueue.add(
        'send-reminder',
        { reminderId: reminder.id, userId: activity.userId },
        {
          jobId: bullJobId,
          delay,
          attempts: 4,
          backoff: { type: 'exponential', delay: 10000 },
          removeOnComplete: 500,
          removeOnFail: 500,
        },
      );
    }
  }

  async syncPeriodRemindersForUserPeriod(
    userId: string,
    planningType: PlanningType,
    periodKey: string,
  ): Promise<void> {
    if (planningType === PlanningType.DAILY) {
      return; // Daily plans remind via individual scheduled activities
    }

    const enabled = await this.isPlanningTypeEnabled(userId, planningType);
    const matchingPlans = await this.prisma.plan.findMany({
      where: { userId, planningType, periodKey },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (!enabled || matchingPlans.length === 0) {
      await this.cancelRemindersByWhere({ userId, planningType, periodKey });
      return;
    }

    const profile = await this.getUserProfileConfig(userId);
    if (!profile) return;

    const canonicalPlanId = matchingPlans[0].id;
    const slots = computePeriodReminderSlots({
      userId,
      planningType,
      periodKey,
      profile,
    });
    const desiredKeys = new Set(slots.map((s) => s.dedupeKey));

    // Cancel any existing PENDING period reminders not in desiredKeys
    const existingPending = await this.prisma.reminder.findMany({
      where: {
        userId,
        planningType,
        periodKey,
        status: ReminderStatus.PENDING,
      },
      select: { id: true, dedupeKey: true, bullJobId: true },
    });

    for (const rem of existingPending) {
      if (!desiredKeys.has(rem.dedupeKey)) {
        await this.prisma.reminder.update({
          where: { id: rem.id },
          data: { status: ReminderStatus.CANCELLED, cancelledAt: new Date() },
        });
        await this.safeRemoveJob(this.remindersQueue, rem.bullJobId);
      }
    }

    for (const slot of slots) {
      const existing = await this.prisma.reminder.findUnique({
        where: { dedupeKey: slot.dedupeKey },
      });

      if (existing && existing.status === ReminderStatus.SENT) {
        continue; // FR-044 / Section 4: never repeat already sent period reminders
      }

      const bullJobId = toBullJobId(
        `rem__${slot.dedupeKey}__${slot.scheduledFor.getTime()}`,
      );
      if (existing?.bullJobId && existing.bullJobId !== bullJobId) {
        await this.safeRemoveJob(this.remindersQueue, existing.bullJobId);
      }

      const reminder = existing
        ? await this.prisma.reminder.update({
            where: { id: existing.id },
            data: {
              planId: canonicalPlanId,
              scheduledFor: slot.scheduledFor,
              localWallTime: slot.localWallTime,
              timezone: slot.timezone,
              status: ReminderStatus.PENDING,
              cancelledAt: null,
              bullJobId,
            },
          })
        : await this.prisma.reminder.create({
            data: {
              userId,
              kind: slot.kind,
              planningType: slot.planningType,
              periodKey: slot.periodKey,
              planId: canonicalPlanId,
              offsetLabel: slot.offsetLabel,
              scheduledFor: slot.scheduledFor,
              localWallTime: slot.localWallTime,
              timezone: slot.timezone,
              status: ReminderStatus.PENDING,
              dedupeKey: slot.dedupeKey,
              bullJobId,
            },
          });

      const delay = Math.max(0, slot.scheduledFor.getTime() - Date.now());
      await this.remindersQueue.add(
        'send-reminder',
        { reminderId: reminder.id, userId },
        {
          jobId: bullJobId,
          delay,
          attempts: 4,
          backoff: { type: 'exponential', delay: 10000 },
          removeOnComplete: 500,
          removeOnFail: 500,
        },
      );
    }
  }

  async pausePlanningTypeReminders(
    userId: string,
    planningType: PlanningType,
  ): Promise<void> {
    await this.cancelRemindersByWhere({ userId, planningType });
  }

  async resumePlanningTypeReminders(
    userId: string,
    planningType: PlanningType,
  ): Promise<void> {
    if (planningType === PlanningType.DAILY) {
      const activities = await this.prisma.activity.findMany({
        where: {
          userId,
          status: {
            in: [
              ActivityStatus.PENDING,
              ActivityStatus.CONFIRMED,
              ActivityStatus.IN_PROGRESS,
            ],
          },
          plan: { planningType: PlanningType.DAILY },
        },
        select: { id: true },
      });
      for (const act of activities) {
        await this.syncActivityRemindersAndDeadline(act.id);
      }
      return;
    }

    const plans = await this.prisma.plan.findMany({
      where: { userId, planningType },
      select: { periodKey: true },
      distinct: ['periodKey'],
    });
    for (const p of plans) {
      await this.syncPeriodRemindersForUserPeriod(
        userId,
        planningType,
        p.periodKey,
      );
    }
  }

  async recalculateForUser(
    userId: string,
    newTimezone?: string,
  ): Promise<void> {
    const profile = await this.getUserProfileConfig(userId);
    if (!profile) return;
    const tz = newTimezone ?? profile.timezone;

    // 1. Recompute active activity UTC instants in the new timezone
    const activeActivities = await this.prisma.activity.findMany({
      where: {
        userId,
        status: {
          in: [
            ActivityStatus.PENDING,
            ActivityStatus.CONFIRMED,
            ActivityStatus.IN_PROGRESS,
          ],
        },
      },
      select: {
        id: true,
        scheduledDate: true,
        startTime: true,
        endTime: true,
      },
    });

    for (const act of activeActivities) {
      const instants = resolveActivityInstants(
        act.scheduledDate,
        act.startTime,
        act.endTime,
        tz,
      );
      await this.prisma.activity.update({
        where: { id: act.id },
        data: {
          startAt: instants.startAt,
          endAt: instants.endAt,
          deadlineAt: instants.deadlineAt,
        },
      });
      await this.syncActivityRemindersAndDeadline(act.id);
    }

    // 2. Recompute period reminders for all distinct enabled period plans
    const enabledTypes = await this.prisma.planningTypePreference.findMany({
      where: { userId, enabled: true },
      select: { planningType: true },
    });
    const enabledSet = new Set(enabledTypes.map((t) => t.planningType));

    for (const pt of [
      PlanningType.WEEKLY,
      PlanningType.MONTHLY,
      PlanningType.ANNUAL,
    ]) {
      if (!enabledSet.has(pt)) continue;
      const distinctPeriods = await this.prisma.plan.findMany({
        where: { userId, planningType: pt },
        select: { periodKey: true },
        distinct: ['periodKey'],
      });
      for (const item of distinctPeriods) {
        await this.syncPeriodRemindersForUserPeriod(userId, pt, item.periodKey);
      }
    }
  }

  async listUserReminders(userId: string, status?: ReminderStatus, limit = 50) {
    return this.prisma.reminder.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      include: {
        plan: {
          select: {
            id: true,
            title: true,
            planningType: true,
            periodKey: true,
          },
        },
        activity: {
          select: {
            id: true,
            title: true,
            scheduledDate: true,
            startTime: true,
            status: true,
          },
        },
      },
      orderBy: [{ scheduledFor: 'asc' }],
      take: Math.min(Math.max(limit, 1), 100),
    });
  }
}
