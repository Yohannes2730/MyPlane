import { BadRequestException, Injectable } from '@nestjs/common';
import { DateTime } from 'luxon';
import { assertValidIanaTimezone } from '../common/utils/timezone.util';
import { PrismaService } from '../database/prisma.service';

export type CalendarView = 'daily' | 'weekly' | 'monthly' | 'annual';

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async getCalendarData(
    userId: string,
    timezone: string,
    view: CalendarView,
    anchorDateStr?: string,
  ) {
    assertValidIanaTimezone(timezone);
    const anchor = anchorDateStr
      ? DateTime.fromISO(anchorDateStr, { zone: timezone })
      : DateTime.now().setZone(timezone);

    if (!anchor.isValid) {
      throw new BadRequestException({
        code: 'INVALID_DATE_FORMAT',
        message: 'Invalid calendar anchor date',
      });
    }

    let rangeStart: DateTime;
    let rangeEnd: DateTime;

    switch (view) {
      case 'daily':
        rangeStart = anchor.startOf('day');
        rangeEnd = anchor.endOf('day');
        break;
      case 'weekly':
        // FR-032: Monday is start of week (Luxon weekday 1)
        rangeStart = anchor.set({ weekday: 1 }).startOf('day');
        rangeEnd = rangeStart.plus({ days: 6 }).endOf('day');
        break;
      case 'monthly':
        rangeStart = anchor.startOf('month');
        rangeEnd = anchor.endOf('month');
        break;
      case 'annual':
        rangeStart = anchor.startOf('year');
        rangeEnd = anchor.endOf('year');
        break;
    }

    const enabledPrefs = await this.prisma.planningTypePreference.findMany({
      where: { userId, enabled: true },
      select: { planningType: true },
    });
    const enabledTypes = enabledPrefs.map((p) => p.planningType);

    const dateFrom = rangeStart.toFormat('yyyy-MM-dd');
    const dateTo = rangeEnd.toFormat('yyyy-MM-dd');

    const [plans, activities] = await Promise.all([
      this.prisma.plan.findMany({
        where: {
          userId,
          planningType: { in: enabledTypes },
          periodStart: { lte: rangeEnd.toJSDate() },
          periodEnd: { gte: rangeStart.toJSDate() },
        },
        include: {
          _count: { select: { activities: true, goals: true } },
        },
        orderBy: [{ periodStart: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.activity.findMany({
        where: {
          userId,
          scheduledDate: { gte: dateFrom, lte: dateTo },
          plan: { planningType: { in: enabledTypes } },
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
          category: true,
        },
        orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
      }),
    ]);

    return {
      view,
      timezone,
      anchorDate: anchor.toFormat('yyyy-MM-dd'),
      dateFrom,
      dateTo,
      enabledPlanningTypes: enabledTypes,
      plans,
      activities,
    };
  }
}
