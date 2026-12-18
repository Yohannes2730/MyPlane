import { ActivityStatus, PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ProgressService } from './progress.service';

describe('ProgressService', () => {
  it('aggregates activity and goal counts while excluding cancelled activities from completion rates', async () => {
    const prisma = {
      activity: {
        groupBy: jest.fn().mockResolvedValue([
          {
            status: ActivityStatus.PENDING,
            planId: 'daily-plan',
            _count: { _all: 3 },
          },
          {
            status: ActivityStatus.COMPLETED,
            planId: 'daily-plan',
            _count: { _all: 2 },
          },
          {
            status: ActivityStatus.CANCELLED,
            planId: 'daily-plan',
            _count: { _all: 1 },
          },
          {
            status: ActivityStatus.MISSED,
            planId: 'weekly-plan',
            _count: { _all: 1 },
          },
        ]),
      },
      goal: {
        groupBy: jest.fn().mockResolvedValue([
          { completed: true, _count: { _all: 2 } },
          { completed: false, _count: { _all: 1 } },
        ]),
      },
      plan: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'daily-plan', planningType: PlanningType.DAILY },
          { id: 'weekly-plan', planningType: PlanningType.WEEKLY },
        ]),
      },
    };
    const service = new ProgressService(prisma as unknown as PrismaService);

    const summary = await service.getSummary('user-1', 'UTC', {
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
      includeDisabled: true,
    });

    expect(summary).toMatchObject({
      total: 7,
      pending: 3,
      completed: 2,
      missed: 1,
      cancelled: 1,
      denominator: 6,
      completionPercentage: 33.3,
      byPlanningType: {
        DAILY: {
          total: 6,
          completed: 2,
          cancelled: 1,
          completionPercentage: 40,
        },
        WEEKLY: {
          total: 1,
          missed: 1,
          completionPercentage: 0,
        },
      },
      goalsSummary: { total: 3, completed: 2 },
    });
    expect(prisma.activity.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.goal.groupBy).toHaveBeenCalledTimes(1);
  });
});
