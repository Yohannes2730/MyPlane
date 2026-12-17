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

    const activities = await this.prisma.activity.findMany({
      where: {
        userId,
        scheduledDate: { gte: dateFrom, lte: dateTo },
        plan: {
          ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
        },
      },
      select: {
        status: true,
        plan: { select: { planningType: true } },
      },
    });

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

    for (const act of activities) {
      const pt = act.plan.planningType;
      if (!byTypeMap[pt]) {
        byTypeMap[pt] = {
          total: 0,
          completed: 0,
          missed: 0,
          cancelled: 0,
          completionPercentage: 0,
        };
      }
      byTypeMap[pt].total++;

      switch (act.status) {
        case ActivityStatus.PENDING:
          pending++;
          break;
        case ActivityStatus.CONFIRMED:
          confirmed++;
          break;
        case ActivityStatus.IN_PROGRESS:
          inProgress++;
          break;
        case ActivityStatus.COMPLETED:
          completed++;
          byTypeMap[pt].completed++;
          break;
        case ActivityStatus.MISSED:
          missed++;
          byTypeMap[pt].missed++;
          break;
        case ActivityStatus.CANCELLED:
          cancelled++;
          byTypeMap[pt].cancelled++;
          break;
      }
    }

    for (const entry of Object.values(byTypeMap)) {
      const denom = entry.total - entry.cancelled;
      entry.completionPercentage =
        denom > 0 ? Math.round((entry.completed / denom) * 1000) / 10 : 0;
    }

    const total = activities.length;
    // FR-060: Cancelled activities excluded from completion-percentage denominator
    const denominator = total - cancelled;
    const completionPercentage =
      denominator > 0 ? Math.round((completed / denominator) * 1000) / 10 : 0;

    const goals = await this.prisma.goal.findMany({
      where: {
        userId,
        ...(planningTypeFilter ? { planningType: planningTypeFilter } : {}),
      },
      select: { completed: true },
    });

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
      goalsSummary: {
        total: goals.length,
        completed: goals.filter((g) => g.completed).length,
      },
    };
  }
}
