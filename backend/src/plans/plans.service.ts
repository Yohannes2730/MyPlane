import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfirmationEntityType, PlanningType, Prisma } from '@prisma/client';
import { computePeriodBounds } from '../common/utils/timezone.util';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly remindersService: RemindersService,
  ) {}

  async list(
    userId: string,
    query: {
      planningType?: PlanningType;
      periodKey?: string;
      includeDisabled?: boolean;
      page: number;
      limit: number;
    },
  ) {
    let allowedTypes: PlanningType[] | undefined;
    if (!query.includeDisabled) {
      const prefs = await this.prisma.planningTypePreference.findMany({
        where: { userId, enabled: true },
        select: { planningType: true },
      });
      allowedTypes = prefs.map((p) => p.planningType);
    }

    const where: Prisma.PlanWhereInput = {
      userId,
      ...(query.planningType
        ? { planningType: query.planningType }
        : allowedTypes
          ? { planningType: { in: allowedTypes } }
          : {}),
      ...(query.periodKey ? { periodKey: query.periodKey } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.plan.findMany({
        where,
        orderBy: [{ periodStart: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          _count: { select: { activities: true, goals: true } },
          activities: {
            select: { status: true },
          },
        },
      }),
      this.prisma.plan.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getById(userId: string, id: string) {
    const plan = await this.prisma.plan.findFirst({
      where: { id, userId },
      include: {
        goals: {
          include: {
            parentGoal: {
              select: { id: true, title: true, planningType: true },
            },
            subGoals: { select: { id: true, title: true, completed: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        activities: {
          include: {
            category: true,
            goal: { select: { id: true, title: true, planningType: true } },
          },
          orderBy: [
            { scheduledDate: 'asc' },
            { startTime: 'asc' },
            { createdAt: 'asc' },
          ],
        },
        confirmations: {
          orderBy: { confirmedAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!plan) {
      throw new NotFoundException({
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
      });
    }
    return plan;
  }

  async create(
    userId: string,
    timezone: string,
    dto: {
      planningType: PlanningType;
      title: string;
      description?: string;
      notes?: string;
      priorities?: string[];
      periodKey: string;
    },
  ) {
    const pref = await this.prisma.planningTypePreference.findUnique({
      where: {
        userId_planningType: { userId, planningType: dto.planningType },
      },
      select: { enabled: true },
    });
    if (pref && !pref.enabled) {
      throw new BadRequestException({
        code: 'PLANNING_TYPE_DISABLED',
        message: `Planning type ${dto.planningType} is currently disabled. Enable it in settings before creating new plans of this type.`,
      });
    }

    const bounds = computePeriodBounds(
      dto.planningType,
      dto.periodKey,
      timezone,
    );

    const plan = await this.prisma.plan.create({
      data: {
        userId,
        planningType: dto.planningType,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        notes: dto.notes?.trim() || null,
        priorities: dto.priorities ?? [],
        periodKey: bounds.periodKey,
        periodStart: bounds.periodStart,
        periodEnd: bounds.periodEnd,
      },
      include: {
        _count: { select: { activities: true, goals: true } },
      },
    });

    await this.remindersService.syncPeriodRemindersForUserPeriod(
      userId,
      plan.planningType,
      plan.periodKey,
    );

    return plan;
  }

  async update(
    userId: string,
    timezone: string,
    id: string,
    dto: {
      title?: string;
      description?: string | null;
      notes?: string | null;
      priorities?: string[];
      periodKey?: string;
    },
  ) {
    const existing = await this.prisma.plan.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
      });
    }

    const bounds = dto.periodKey
      ? computePeriodBounds(existing.planningType, dto.periodKey, timezone)
      : null;

    const updated = await this.prisma.plan.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.notes !== undefined
          ? { notes: dto.notes?.trim() || null }
          : {}),
        ...(dto.priorities !== undefined ? { priorities: dto.priorities } : {}),
        ...(bounds
          ? {
              periodKey: bounds.periodKey,
              periodStart: bounds.periodStart,
              periodEnd: bounds.periodEnd,
            }
          : {}),
      },
    });

    if (bounds && bounds.periodKey !== existing.periodKey) {
      await this.remindersService.syncPeriodRemindersForUserPeriod(
        userId,
        existing.planningType,
        existing.periodKey,
      );
      await this.remindersService.syncPeriodRemindersForUserPeriod(
        userId,
        updated.planningType,
        updated.periodKey,
      );
    }

    return this.getById(userId, id);
  }

  async confirm(userId: string, id: string, channel = 'APP') {
    const plan = await this.prisma.plan.findFirst({
      where: { id, userId },
    });
    if (!plan) {
      throw new NotFoundException({
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
      });
    }

    const now = new Date();
    const [updated] = await this.prisma.$transaction([
      this.prisma.plan.update({
        where: { id },
        data: { confirmedAt: now },
      }),
      this.prisma.confirmation.create({
        data: {
          userId,
          entityType: ConfirmationEntityType.PLAN,
          planId: id,
          channel,
          confirmedAt: now,
        },
      }),
    ]);

    return updated;
  }

  async remove(userId: string, id: string) {
    const plan = await this.prisma.plan.findFirst({
      where: { id, userId },
      include: {
        activities: { select: { id: true, deadlineAt: true } },
      },
    });
    if (!plan) {
      throw new NotFoundException({
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
      });
    }

    // Cancel pending reminders & deadlines for this plan and its activities before deletion (FR-018, FR-045)
    await this.remindersService.cancelRemindersByWhere({ planId: id });
    for (const act of plan.activities) {
      await this.remindersService.cancelRemindersByWhere({
        activityId: act.id,
      });
      await this.remindersService.cancelActivityDeadline(
        act.id,
        act.deadlineAt,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.plan.delete({ where: { id } });
      await tx.auditEvent.create({
        data: {
          userId,
          action: 'PLAN_DELETED',
          entityType: 'PLAN',
          entityId: id,
          metadata: {
            planningType: plan.planningType,
            periodKey: plan.periodKey,
            deletedActivityCount: plan.activities.length,
          },
        },
      });
    });

    // Re-sync period reminders if another plan still exists for the same period (FR-015, FR-016)
    await this.remindersService.syncPeriodRemindersForUserPeriod(
      userId,
      plan.planningType,
      plan.periodKey,
    );

    return { deleted: true, id };
  }
}
