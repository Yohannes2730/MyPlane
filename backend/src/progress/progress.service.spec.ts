import { BadRequestException } from '@nestjs/common';
import { ActivityStatus, PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ProgressService } from './progress.service';

describe('ProgressService', () => {
  function createService(
    activityRows: Array<{
      status: ActivityStatus;
      plan: { planningType: PlanningType };
    }> = [],
  ) {
    const prisma = {
      planningTypePreference: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ planningType: PlanningType.WEEKLY }]),
      },
      activity: {
        findMany: jest.fn().mockResolvedValue(activityRows),
      },
      goal: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ completed: true }, { completed: false }]),
      },
    };

    return {
      service: new ProgressService(prisma as unknown as PrismaService),
      prisma,
    };
  }

  it('does not return disabled planning types for an explicit filter', async () => {
    const { service, prisma } = createService();

    await service.getSummary('user-1', 'UTC', {
      planningType: PlanningType.DAILY,
    });

    const calls = prisma.activity.findMany.mock.calls as unknown[][];
    const args = calls[0]?.[0] as {
      where: { plan: { planningType: { in: PlanningType[] } } };
    };
    expect(args.where.plan).toEqual({
      planningType: { in: [] },
    });
  });

  it('rejects invalid and reversed date ranges', async () => {
    const { service } = createService();

    await expect(
      service.getSummary('user-1', 'UTC', {
        dateFrom: '2026-02-30',
        dateTo: '2026-03-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.getSummary('user-1', 'UTC', {
        dateFrom: '2026-03-02',
        dateTo: '2026-03-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('excludes cancelled activities from the completion denominator', async () => {
    const { service } = createService([
      {
        status: ActivityStatus.COMPLETED,
        plan: { planningType: PlanningType.WEEKLY },
      },
      {
        status: ActivityStatus.CANCELLED,
        plan: { planningType: PlanningType.WEEKLY },
      },
    ]);

    const summary = await service.getSummary('user-1', 'UTC', {
      includeDisabled: true,
    });

    expect(summary.denominator).toBe(1);
    expect(summary.completionPercentage).toBe(100);
  });
});
