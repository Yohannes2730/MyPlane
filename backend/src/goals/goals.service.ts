import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GOAL_PARENT_PLANNING_TYPE } from '@myplane/shared';
import { PlanningType, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class GoalsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    userId: string,
    query: {
      planningType?: PlanningType;
      planId?: string;
      completed?: boolean;
    },
  ) {
    const where: Prisma.GoalWhereInput = {
      userId,
      ...(query.planningType ? { planningType: query.planningType } : {}),
      ...(query.planId ? { planId: query.planId } : {}),
      ...(query.completed !== undefined ? { completed: query.completed } : {}),
    };

    return this.prisma.goal.findMany({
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
        parentGoal: { select: { id: true, title: true, planningType: true } },
        subGoals: {
          select: {
            id: true,
            title: true,
            completed: true,
            planningType: true,
          },
        },
        _count: { select: { activities: true, subGoals: true } },
      },
      orderBy: [{ completed: 'asc' }, { createdAt: 'desc' }],
    });
  }

  private async validateParentGoal(
    userId: string,
    childId: string | null,
    childPlanningType: PlanningType,
    parentGoalId: string,
  ): Promise<void> {
    if (childId && parentGoalId === childId) {
      throw new BadRequestException({
        code: 'GOAL_SELF_PARENT',
        message: 'A goal cannot be its own parent.',
      });
    }

    const parent = await this.prisma.goal.findFirst({
      where: { id: parentGoalId, userId },
      select: { id: true, planningType: true, parentGoalId: true },
    });
    if (!parent) {
      throw new NotFoundException({
        code: 'PARENT_GOAL_NOT_FOUND',
        message: 'Parent goal not found',
      });
    }

    // FR-017 hierarchy check: same planningType (sub-goal) OR legal upward link (WEEKLY->MONTHLY, MONTHLY->ANNUAL)
    if (parent.planningType !== childPlanningType) {
      const expectedParentType = GOAL_PARENT_PLANNING_TYPE[childPlanningType];
      if (!expectedParentType || parent.planningType !== expectedParentType) {
        throw new BadRequestException({
          code: 'INVALID_GOAL_HIERARCHY',
          message: `A ${childPlanningType} goal can only link to another ${childPlanningType} goal or a ${expectedParentType ?? 'higher-level'} goal.`,
        });
      }
    }

    // Cycle detection across ancestor chain
    if (childId) {
      const visited = new Set<string>([childId, parent.id]);
      let cursor = parent.parentGoalId;
      let steps = 0;
      while (cursor && steps < 50) {
        if (visited.has(cursor)) {
          throw new BadRequestException({
            code: 'GOAL_CYCLE_DETECTED',
            message: 'Circular parent-child goal relationship is not allowed.',
          });
        }
        visited.add(cursor);
        const next = await this.prisma.goal.findFirst({
          where: { id: cursor, userId },
          select: { parentGoalId: true },
        });
        cursor = next?.parentGoalId ?? null;
        steps++;
      }
    }
  }

  async create(
    userId: string,
    dto: {
      planId?: string;
      planningType: PlanningType;
      parentGoalId?: string;
      title: string;
      description?: string;
      targetValue?: number;
      currentValue?: number;
      unit?: string;
    },
  ) {
    if (dto.planId) {
      const plan = await this.prisma.plan.findFirst({
        where: { id: dto.planId, userId },
        select: { id: true, planningType: true },
      });
      if (!plan) {
        throw new NotFoundException({
          code: 'PLAN_NOT_FOUND',
          message: 'Associated plan not found',
        });
      }
      if (plan.planningType !== dto.planningType) {
        throw new BadRequestException({
          code: 'GOAL_PLAN_TYPE_MISMATCH',
          message: `Goal planningType (${dto.planningType}) must match plan planningType (${plan.planningType}).`,
        });
      }
    }

    if (dto.parentGoalId) {
      await this.validateParentGoal(
        userId,
        null,
        dto.planningType,
        dto.parentGoalId,
      );
    }

    return this.prisma.goal.create({
      data: {
        userId,
        planId: dto.planId ?? null,
        planningType: dto.planningType,
        parentGoalId: dto.parentGoalId ?? null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        targetValue: dto.targetValue ?? null,
        currentValue: dto.currentValue ?? 0,
        unit: dto.unit?.trim() || null,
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
        parentGoal: { select: { id: true, title: true, planningType: true } },
      },
    });
  }

  async update(
    userId: string,
    id: string,
    dto: {
      title?: string;
      description?: string | null;
      parentGoalId?: string | null;
      targetValue?: number | null;
      currentValue?: number | null;
      unit?: string | null;
      completed?: boolean;
    },
  ) {
    const existing = await this.prisma.goal.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'GOAL_NOT_FOUND',
        message: 'Goal not found',
      });
    }

    if (dto.parentGoalId) {
      await this.validateParentGoal(
        userId,
        id,
        existing.planningType,
        dto.parentGoalId,
      );
    }

    const completedUpdate =
      dto.completed !== undefined
        ? {
            completed: dto.completed,
            completedAt: dto.completed ? new Date() : null,
          }
        : {};

    return this.prisma.goal.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.parentGoalId !== undefined
          ? { parentGoalId: dto.parentGoalId }
          : {}),
        ...(dto.targetValue !== undefined
          ? { targetValue: dto.targetValue }
          : {}),
        ...(dto.currentValue !== undefined
          ? { currentValue: dto.currentValue }
          : {}),
        ...(dto.unit !== undefined ? { unit: dto.unit?.trim() || null } : {}),
        ...completedUpdate,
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
        parentGoal: { select: { id: true, title: true, planningType: true } },
        subGoals: { select: { id: true, title: true, completed: true } },
      },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.goal.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'GOAL_NOT_FOUND',
        message: 'Goal not found',
      });
    }
    await this.prisma.goal.delete({ where: { id } });
    return { deleted: true, id };
  }
}
