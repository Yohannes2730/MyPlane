import { BadRequestException, Injectable } from '@nestjs/common';
import type { ProgressSummary } from '@myplane/shared';
import { ActivityStatus, PlanningType } from '@prisma/client';
import { DateTime } from 'luxon';
import { PrismaService } from '../database/prisma.service';
import { assertValidIanaTimezone } from '../common/utils/timezone.util';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(
    userId: string,
    timezone: string,
    options: {
      dateFrom?: string;
      dateTo?: string;
      planningType?: PlanningType;
      includeDisabled?: boolean;
    } = {},
  ): Promise<
    ProgressSummary & {
      byPlanningType: Record<
        string,
        {
          total: number;
          completed: number;
          missed: number;
          cancelled: number;
          completionPercentage: number;
        }
      >;
      goalsSummary: { total: number; completed: number };
    }
  > {
    assertValidIanaTimezone(timezone);

    const now = DateTime.now().setZone(timezone);
    const dateFrom =
      options.dateFrom ?? now.startOf('month').toFormat('yyyy-MM-dd');
    const dateTo = options.dateTo ?? now.endOf('month').toFormat('yyyy-MM-dd');

    for (const [fieldName, date] of [
      ['dateFrom', dateFrom],
      ['dateTo', dateTo],
    ] as const) {
      const parsed = DateTime.fromISO(date, { zone: timezone });
      if (!parsed.isValid || parsed.toFormat('yyyy-MM-dd') !== date) {
        throw new BadRequestException({
          code: 'INVALID_DATE_FORMAT',
          message: `Invalid ${fieldName} date`,
        });
      }
    }

    if (dateFrom > dateTo) {
      throw new BadRequestException({
        code: 'INVALID_DATE_RANGE',
        message: 'dateFrom must not be after dateTo',
      });
    }

    let allowedTypes: PlanningType[] | undefined;
    if (!options.includeDisabled) {
      const prefs = await this.prisma.planningTypePreference.findMany({
        where: { userId, enabled: true },
        select: { planningType: true },
      });
      allowedTypes = prefs.map((p) => p.planningType);
    }

    const planningTypeFilter =
      options.planningType && allowedTypes
        ? allowedTypes.includes(options.planningType)
          ? options.planningType
          : { in: [] as PlanningType[] }
        : options.planningType
          ? options.planningType
          : allowedTypes
            ? { in: allowedTypes }
            : undefined;

    const [activityGroups, goalGroups] = await Promise.all([
      this.prisma.activity.groupBy({
        by: ['status', 'planId'],
        where: {
          userId,
          scheduledDate: { gte: dateFrom, lte: dateTo },
          plan: {
            ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
          },
        },
        _count: { _all: true },
      }),
      this.prisma.goal.groupBy({
        by: ['completed'],
        where: {
          userId,
          ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
        },
        _count: { _all: true },
      }),
    ]);

    const planIds = [...new Set(activityGroups.map((group) => group.planId))];
    const plans = planIds.length
      ? await this.prisma.plan.findMany({
          where: { userId, id: { in: planIds } },
          select: { id: true, planningType: true },
        })
      : [];
    const planningTypeByPlan = new Map(
      plans.map((plan) => [plan.id, plan.planningType]),
    );

    let total = 0;
    let pending = 0;
    let confirmed = 0;
    let inProgress = 0;
    let completed = 0;
    let missed = 0;
    let cancelled = 0;

    const byTypeMap: Record<
      string,
      {
        total: number;
        completed: number;
        missed: number;
        cancelled: number;
        completionPercentage: number;
      }
    > = {};

    for (const activityGroup of activityGroups) {
      const pt = planningTypeByPlan.get(activityGroup.planId);
      if (!pt) {
        throw new Error(
          `Missing plan type for activity plan ${activityGroup.planId}`,
        );
      }

      const count = activityGroup._count._all;
      total += count;
      if (!byTypeMap[pt]) {
        byTypeMap[pt] = {
          total: 0,
          completed: 0,
          missed: 0,
          cancelled: 0,
          completionPercentage: 0,
        };
      }
      byTypeMap[pt].total += count;

      switch (activityGroup.status) {
        case ActivityStatus.PENDING:
          pending += count;
          break;
        case ActivityStatus.CONFIRMED:
          confirmed += count;
          break;
        case ActivityStatus.IN_PROGRESS:
          inProgress += count;
          break;
        case ActivityStatus.COMPLETED:
          completed += count;
          byTypeMap[pt].completed += count;
          break;
        case ActivityStatus.MISSED:
          missed += count;
          byTypeMap[pt].missed += count;
          break;
        case ActivityStatus.CANCELLED:
          cancelled += count;
          byTypeMap[pt].cancelled += count;
          break;
      }
    }

    for (const entry of Object.values(byTypeMap)) {
      const denom = entry.total - entry.cancelled;
      entry.completionPercentage =
        denom > 0 ? Math.round((entry.completed / denom) * 1000) / 10 : 0;
    }

    // FR-060: Cancelled activities excluded from completion-percentage denominator
    const denominator = total - cancelled;
    const completionPercentage =
      denominator > 0 ? Math.round((completed / denominator) * 1000) / 10 : 0;

    const goalsSummary = goalGroups.reduce(
      (summary, group) => {
        summary.total += group._count._all;
        if (group.completed) summary.completed += group._count._all;
        return summary;
      },
      { total: 0, completed: 0 },
    );

    return {
      dateFrom,
      dateTo,
      includedStatuses: [
        'PENDING',
        'CONFIRMED',
        'IN_PROGRESS',
        'COMPLETED',
        'MISSED',
      ],
      excludedFromDenominator: ['CANCELLED'],
      total,
      pending,
      confirmed,
      inProgress,
      completed,
      missed,
      cancelled,
      denominator,
      completionPercentage,
      byPlanningType: byTypeMap,
      goalsSummary,
    };
  }
}
