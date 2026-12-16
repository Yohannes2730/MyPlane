import { BadRequestException, Injectable } from '@nestjs/common';
import { PlanningType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';

const ALL_TYPES: PlanningType[] = [
  PlanningType.DAILY,
  PlanningType.WEEKLY,
  PlanningType.MONTHLY,
  PlanningType.ANNUAL,
];

@Injectable()
export class PlanningPreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly remindersService: RemindersService,
  ) {}

  async listPreferences(userId: string) {
    const prefs = await this.prisma.planningTypePreference.findMany({
      where: { userId },
      orderBy: { planningType: 'asc' },
    });

    const planCounts = await this.prisma.plan.groupBy({
      by: ['planningType'],
      where: { userId },
      _count: { _all: true },
    });
    const countMap = new Map(
      planCounts.map((c) => [c.planningType, c._count._all]),
    );

    const prefMap = new Map(prefs.map((p) => [p.planningType, p]));
    return ALL_TYPES.map((planningType) => ({
      planningType,
      enabled: prefMap.get(planningType)?.enabled ?? true,
      planCount: countMap.get(planningType) ?? 0,
      updatedAt: prefMap.get(planningType)?.updatedAt ?? new Date(),
    }));
  }

  async updatePreferences(
    userId: string,
    updates: Array<{ planningType: PlanningType; enabled: boolean }>,
  ) {
    const current = await this.listPreferences(userId);
    const nextState = new Map<PlanningType, boolean>(
      current.map((item) => [item.planningType, item.enabled]),
    );

    for (const u of updates) {
      nextState.set(u.planningType, u.enabled);
    }

    const enabledCount = Array.from(nextState.values()).filter(Boolean).length;
    if (enabledCount === 0) {
      throw new BadRequestException({
        code: 'CANNOT_DISABLE_ALL_PLANNING_TYPES',
        message: 'At least one planning type must remain enabled.',
      });
    }

    const previousMap = new Map(
      current.map((item) => [item.planningType, item.enabled]),
    );

    await this.prisma.$transaction(async (tx) => {
      for (const [planningType, enabled] of nextState.entries()) {
        await tx.planningTypePreference.upsert({
          where: { userId_planningType: { userId, planningType } },
          update: { enabled },
          create: { userId, planningType, enabled },
        });
      }
    });

    for (const [planningType, enabled] of nextState.entries()) {
      const wasEnabled = previousMap.get(planningType) ?? true;
      if (wasEnabled && !enabled) {
        await this.remindersService.pausePlanningTypeReminders(
          userId,
          planningType,
        );
      } else if (!wasEnabled && enabled) {
        await this.remindersService.resumePlanningTypeReminders(
          userId,
          planningType,
        );
      }
    }

    return this.listPreferences(userId);
  }

  async getPreservedData(userId: string, planningType: PlanningType) {
    const pref = await this.prisma.planningTypePreference.findUnique({
      where: { userId_planningType: { userId, planningType } },
      select: { enabled: true },
    });

    const plans = await this.prisma.plan.findMany({
      where: { userId, planningType },
      orderBy: [{ periodStart: 'desc' }, { createdAt: 'desc' }],
      include: {
        goals: true,
        activities: {
          orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
        },
        _count: { select: { activities: true, goals: true } },
      },
    });

    return {
      planningType,
      enabled: pref?.enabled ?? true,
      plans,
    };
  }
}
