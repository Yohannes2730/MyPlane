import { Injectable } from '@nestjs/common';
import { ActivityStatus, ReminderStatus } from '@prisma/client';
import { DateTime } from 'luxon';
import { PrismaService } from '../database/prisma.service';
import { ProgressService } from '../progress/progress.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly progressService: ProgressService,
  ) {}

  async getOverview(userId: string, timezone: string) {
    const nowDt = DateTime.now().setZone(timezone);
    const todayStr = nowDt.toFormat('yyyy-MM-dd');
    const upcomingLimitStr = nowDt.plus({ days: 7 }).toFormat('yyyy-MM-dd');
    const now = new Date();

    const enabledPrefs = await this.prisma.planningTypePreference.findMany({
      where: { userId, enabled: true },
      orderBy: { planningType: 'asc' },
    });
    const enabledTypes = enabledPrefs.map((p) => p.planningType);

    const activityInclude = {
      plan: {
        select: { id: true, title: true, planningType: true, periodKey: true },
      },
      category: true,
      goal: { select: { id: true, title: true } },
    };

    const [
      todayActivities,
      upcomingActivities,
      overdueActivities,
      overdueCount,
      pendingConfirmationsActivities,
      pendingConfirmationsPlans,
      upcomingReminders,
      upcomingRemindersCount,
      completedActivities,
      unreadNotificationsCount,
      progress,
    ] = await Promise.all([
      this.prisma.activity.findMany({
        where: {
          userId,
          scheduledDate: todayStr,
          plan: { planningType: { in: enabledTypes } },
        },
        include: activityInclude,
        orderBy: [{ startTime: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.activity.findMany({
        where: {
          userId,
          scheduledDate: { gt: todayStr, lte: upcomingLimitStr },
          status: {
            in: [
              ActivityStatus.PENDING,
              ActivityStatus.CONFIRMED,
              ActivityStatus.IN_PROGRESS,
            ],
          },
          plan: { planningType: { in: enabledTypes } },
        },
        include: activityInclude,
        orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
        take: 15,
      }),
      this.prisma.activity.findMany({
        where: {
          userId,
          plan: { planningType: { in: enabledTypes } },
          OR: [
            { status: ActivityStatus.MISSED },
            {
              status: {
                in: [
                  ActivityStatus.PENDING,
                  ActivityStatus.CONFIRMED,
                  ActivityStatus.IN_PROGRESS,
                ],
              },
              deadlineAt: { lt: now },
            },
          ],
        },
        include: activityInclude,
        orderBy: { deadlineAt: 'desc' },
        take: 15,
      }),
      this.prisma.activity.count({
        where: {
          userId,
          plan: { planningType: { in: enabledTypes } },
          OR: [
            { status: ActivityStatus.MISSED },
            {
              status: {
                in: [
                  ActivityStatus.PENDING,
                  ActivityStatus.CONFIRMED,
                  ActivityStatus.IN_PROGRESS,
                ],
              },
              deadlineAt: { lt: now },
            },
          ],
        },
      }),
      this.prisma.activity.findMany({
        where: {
          userId,
          status: ActivityStatus.PENDING,
          plan: { planningType: { in: enabledTypes } },
        },
        include: activityInclude,
        orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
        take: 15,
      }),
      this.prisma.plan.findMany({
        where: {
          userId,
          confirmedAt: null,
          planningType: { in: enabledTypes },
          periodEnd: { gte: now },
        },
        select: {
          id: true,
          title: true,
          planningType: true,
          periodKey: true,
          periodStart: true,
          periodEnd: true,
        },
        orderBy: { periodStart: 'asc' },
        take: 10,
      }),
      this.prisma.reminder.findMany({
        where: {
          userId,
          status: ReminderStatus.PENDING,
          planningType: { in: enabledTypes },
          scheduledFor: { gte: now },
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
            },
          },
        },
        orderBy: { scheduledFor: 'asc' },
        take: 15,
      }),
      this.prisma.reminder.count({
        where: {
          userId,
          status: ReminderStatus.PENDING,
          planningType: { in: enabledTypes },
          scheduledFor: { gte: now },
        },
      }),
      this.prisma.activity.findMany({
        where: {
          userId,
          status: ActivityStatus.COMPLETED,
          plan: { planningType: { in: enabledTypes } },
        },
        include: activityInclude,
        orderBy: { completedAt: 'desc' },
        take: 10,
      }),
      this.prisma.notification.count({
        where: { userId, readAt: null },
      }),
      this.progressService.getSummary(userId, timezone),
    ]);

    return {
      today: todayStr,
      timezone,
      enabledPlanningTypes: enabledTypes,
      unreadNotificationsCount,
      overdueCount,
      upcomingRemindersCount,
      todayActivities,
      upcomingActivities,
      overdueActivities,
      pendingConfirmations: {
        activities: pendingConfirmationsActivities,
        plans: pendingConfirmationsPlans,
      },
      upcomingReminders,
      completedActivities,
      progress,
    };
  }
}
