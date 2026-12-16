import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ACTIVITY_GOAL_PLANNING_TYPE,
  isLegalActivityTransition,
} from '@myplane/shared';
import {
  ActivityStatus,
  ConfirmationEntityType,
  PlanningType,
  PriorityLevel,
  Prisma,
} from '@prisma/client';
import { resolveActivityInstants } from '../common/utils/timezone.util';
import { PrismaService } from '../database/prisma.service';
import { RemindersService } from '../reminders/reminders.service';

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly remindersService: RemindersService,
  ) {}

  private async validateAssociations(
    userId: string,
    planPlanningType: PlanningType,
    categoryId?: string | null,
    goalId?: string | null,
  ): Promise<void> {
    if (categoryId) {
      const cat = await this.prisma.category.findFirst({
        where: { id: categoryId, userId },
        select: { id: true },
      });
      if (!cat) {
        throw new NotFoundException({
          code: 'CATEGORY_NOT_FOUND',
          message: 'Category not found',
        });
      }
    }

    if (goalId) {
      const goal = await this.prisma.goal.findFirst({
        where: { id: goalId, userId },
        select: { id: true, planningType: true },
      });
      if (!goal) {
        throw new NotFoundException({
          code: 'GOAL_NOT_FOUND',
          message: 'Goal not found',
        });
      }

      // FR-017: Daily activity can associate to a weekly goal (or same-level goal)
      const expectedHigher = ACTIVITY_GOAL_PLANNING_TYPE[planPlanningType];
      if (
        goal.planningType !== planPlanningType &&
        (!expectedHigher || goal.planningType !== expectedHigher)
      ) {
        throw new BadRequestException({
          code: 'INVALID_ACTIVITY_GOAL_LINK',
          message: `An activity in a ${planPlanningType} plan can link to a ${planPlanningType} or ${expectedHigher ?? planPlanningType} goal.`,
        });
      }
    }
  }

  async list(
    userId: string,
    query: {
      planId?: string;
      status?: ActivityStatus;
      dateFrom?: string;
      dateTo?: string;
      overdue?: boolean;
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

    const where: Prisma.ActivityWhereInput = {
      userId,
      ...(query.planId ? { planId: query.planId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            scheduledDate: {
              ...(query.dateFrom ? { gte: query.dateFrom } : {}),
              ...(query.dateTo ? { lte: query.dateTo } : {}),
            },
          }
        : {}),
      ...(query.overdue
        ? {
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
                deadlineAt: { lt: new Date() },
              },
            ],
          }
        : {}),
      ...(allowedTypes ? { plan: { planningType: { in: allowedTypes } } } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.activity.findMany({
        where,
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
          goal: { select: { id: true, title: true, planningType: true } },
        },
        orderBy: [
          { scheduledDate: 'asc' },
          { startTime: 'asc' },
          { createdAt: 'asc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.activity.count({ where }),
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
    const activity = await this.prisma.activity.findFirst({
      where: { id, userId },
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
        goal: { select: { id: true, title: true, planningType: true } },
        reminders: { orderBy: { scheduledFor: 'asc' } },
        confirmations: { orderBy: { confirmedAt: 'desc' } },
      },
    });
    if (!activity) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }
    return activity;
  }

  async create(
    userId: string,
    timezone: string,
    dto: {
      planId: string;
      categoryId?: string;
      goalId?: string;
      title: string;
      description?: string;
      scheduledDate: string;
      startTime?: string;
      endTime?: string;
      priority?: PriorityLevel;
      remindersEnabled?: boolean;
      reminderMinutes?: number[];
    },
  ) {
    const plan = await this.prisma.plan.findFirst({
      where: { id: dto.planId, userId },
      select: { id: true, planningType: true },
    });
    if (!plan) {
      throw new NotFoundException({
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
      });
    }

    await this.validateAssociations(
      userId,
      plan.planningType,
      dto.categoryId,
      dto.goalId,
    );

    const instants = resolveActivityInstants(
      dto.scheduledDate,
      dto.startTime,
      dto.endTime,
      timezone,
    );

    const activity = await this.prisma.activity.create({
      data: {
        userId,
        planId: dto.planId,
        categoryId: dto.categoryId ?? null,
        goalId: dto.goalId ?? null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        scheduledDate: dto.scheduledDate,
        startTime: dto.startTime ?? null,
        endTime: dto.endTime ?? null,
        startAt: instants.startAt,
        endAt: instants.endAt,
        deadlineAt: instants.deadlineAt,
        priority: dto.priority ?? PriorityLevel.MEDIUM,
        remindersEnabled: dto.remindersEnabled ?? true,
        reminderMinutes: dto.reminderMinutes ?? [],
        status: ActivityStatus.PENDING,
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(activity.id);
    return activity;
  }

  async update(
    userId: string,
    timezone: string,
    id: string,
    dto: {
      title?: string;
      description?: string | null;
      categoryId?: string | null;
      goalId?: string | null;
      priority?: PriorityLevel;
      remindersEnabled?: boolean;
      reminderMinutes?: number[];
      scheduledDate?: string;
      startTime?: string | null;
      endTime?: string | null;
    },
  ) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
      include: { plan: { select: { planningType: true } } },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    await this.validateAssociations(
      userId,
      existing.plan.planningType,
      dto.categoryId,
      dto.goalId,
    );

    const nextDate = dto.scheduledDate ?? existing.scheduledDate;
    const nextStart =
      dto.startTime !== undefined ? dto.startTime : existing.startTime;
    const nextEnd = dto.endTime !== undefined ? dto.endTime : existing.endTime;

    const scheduleChanged =
      dto.scheduledDate !== undefined ||
      dto.startTime !== undefined ||
      dto.endTime !== undefined;

    const instants = scheduleChanged
      ? resolveActivityInstants(nextDate, nextStart, nextEnd, timezone)
      : null;

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.goalId !== undefined ? { goalId: dto.goalId } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.remindersEnabled !== undefined
          ? { remindersEnabled: dto.remindersEnabled }
          : {}),
        ...(dto.reminderMinutes !== undefined
          ? { reminderMinutes: dto.reminderMinutes }
          : {}),
        ...(instants
          ? {
              scheduledDate: nextDate,
              startTime: nextStart,
              endTime: nextEnd,
              startAt: instants.startAt,
              endAt: instants.endAt,
              deadlineAt: instants.deadlineAt,
            }
          : {}),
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async reschedule(
    userId: string,
    timezone: string,
    id: string,
    dto: {
      scheduledDate: string;
      startTime?: string | null;
      endTime?: string | null;
    },
  ) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (
      existing.status === ActivityStatus.COMPLETED ||
      existing.status === ActivityStatus.CANCELLED
    ) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot reschedule an activity with status ${existing.status}. Reopen it first.`,
      });
    }

    const instants = resolveActivityInstants(
      dto.scheduledDate,
      dto.startTime ?? null,
      dto.endTime ?? null,
      timezone,
    );

    const nextStatus =
      existing.status === ActivityStatus.MISSED
        ? ActivityStatus.PENDING
        : existing.status;

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        scheduledDate: dto.scheduledDate,
        startTime: dto.startTime ?? null,
        endTime: dto.endTime ?? null,
        startAt: instants.startAt,
        endAt: instants.endAt,
        deadlineAt: instants.deadlineAt,
        status: nextStatus,
        missedAt: null,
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    // FR-026: cancels pending reminders and schedules replacements
    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async confirm(userId: string, id: string, channel = 'APP') {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (
      existing.status !== ActivityStatus.PENDING &&
      existing.status !== ActivityStatus.CONFIRMED
    ) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot confirm activity in status ${existing.status}.`,
      });
    }

    const now = new Date();
    const [updated] = await this.prisma.$transaction([
      this.prisma.activity.update({
        where: { id },
        data: {
          status: ActivityStatus.CONFIRMED,
          confirmedAt: existing.confirmedAt ?? now,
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
          goal: { select: { id: true, title: true, planningType: true } },
        },
      }),
      this.prisma.confirmation.create({
        data: {
          userId,
          entityType: ConfirmationEntityType.ACTIVITY,
          activityId: id,
          channel,
          confirmedAt: now,
        },
      }),
    ]);

    // FR-030: Confirming cancels later pre-start reminders while keeping deadline intact
    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async start(userId: string, id: string) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (
      !isLegalActivityTransition(existing.status, ActivityStatus.IN_PROGRESS)
    ) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot start activity from status ${existing.status}.`,
      });
    }

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        status: ActivityStatus.IN_PROGRESS,
        startedAt: existing.startedAt ?? new Date(),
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async complete(userId: string, id: string) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (!isLegalActivityTransition(existing.status, ActivityStatus.COMPLETED)) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot complete activity from status ${existing.status}.`,
      });
    }

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        status: ActivityStatus.COMPLETED,
        completedAt: existing.completedAt ?? new Date(),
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async cancel(userId: string, id: string) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (!isLegalActivityTransition(existing.status, ActivityStatus.CANCELLED)) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot cancel activity from status ${existing.status}.`,
      });
    }

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        status: ActivityStatus.CANCELLED,
        cancelledAt: existing.cancelledAt ?? new Date(),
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async reopen(userId: string, id: string) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    if (!isLegalActivityTransition(existing.status, ActivityStatus.PENDING)) {
      throw new BadRequestException({
        code: 'INVALID_ACTIVITY_TRANSITION',
        message: `Cannot reopen activity from status ${existing.status}.`,
      });
    }

    const updated = await this.prisma.activity.update({
      where: { id },
      data: {
        status: ActivityStatus.PENDING,
        completedAt: null,
        cancelledAt: null,
        missedAt: null,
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
        goal: { select: { id: true, title: true, planningType: true } },
      },
    });

    await this.remindersService.syncActivityRemindersAndDeadline(id);
    return updated;
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.activity.findFirst({
      where: { id, userId },
      select: { id: true, deadlineAt: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ACTIVITY_NOT_FOUND',
        message: 'Activity not found',
      });
    }

    await this.remindersService.cancelRemindersByWhere({ activityId: id });
    await this.remindersService.cancelActivityDeadline(id, existing.deadlineAt);
    await this.prisma.activity.delete({ where: { id } });

    return { deleted: true, id };
  }
}
