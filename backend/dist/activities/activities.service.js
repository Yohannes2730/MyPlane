"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivitiesService = void 0;
const common_1 = require("@nestjs/common");
const shared_1 = require("@myplane/shared");
const client_1 = require("@prisma/client");
const timezone_util_1 = require("../common/utils/timezone.util");
const prisma_service_1 = require("../database/prisma.service");
const reminders_service_1 = require("../reminders/reminders.service");
let ActivitiesService = class ActivitiesService {
    prisma;
    remindersService;
    constructor(prisma, remindersService) {
        this.prisma = prisma;
        this.remindersService = remindersService;
    }
    async validateAssociations(userId, planPlanningType, categoryId, goalId) {
        if (categoryId) {
            const cat = await this.prisma.category.findFirst({
                where: { id: categoryId, userId },
                select: { id: true },
            });
            if (!cat) {
                throw new common_1.NotFoundException({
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
                throw new common_1.NotFoundException({
                    code: 'GOAL_NOT_FOUND',
                    message: 'Goal not found',
                });
            }
            const expectedHigher = shared_1.ACTIVITY_GOAL_PLANNING_TYPE[planPlanningType];
            if (goal.planningType !== planPlanningType &&
                (!expectedHigher || goal.planningType !== expectedHigher)) {
                throw new common_1.BadRequestException({
                    code: 'INVALID_ACTIVITY_GOAL_LINK',
                    message: `An activity in a ${planPlanningType} plan can link to a ${planPlanningType} or ${expectedHigher ?? planPlanningType} goal.`,
                });
            }
        }
    }
    async list(userId, query) {
        let allowedTypes;
        if (!query.includeDisabled) {
            const prefs = await this.prisma.planningTypePreference.findMany({
                where: { userId, enabled: true },
                select: { planningType: true },
            });
            allowedTypes = prefs.map((p) => p.planningType);
        }
        const where = {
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
                        { status: client_1.ActivityStatus.MISSED },
                        {
                            status: {
                                in: [
                                    client_1.ActivityStatus.PENDING,
                                    client_1.ActivityStatus.CONFIRMED,
                                    client_1.ActivityStatus.IN_PROGRESS,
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
    async getById(userId, id) {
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
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        return activity;
    }
    async create(userId, timezone, dto) {
        const plan = await this.prisma.plan.findFirst({
            where: { id: dto.planId, userId },
            select: { id: true, planningType: true },
        });
        if (!plan) {
            throw new common_1.NotFoundException({
                code: 'PLAN_NOT_FOUND',
                message: 'Plan not found',
            });
        }
        await this.validateAssociations(userId, plan.planningType, dto.categoryId, dto.goalId);
        const instants = (0, timezone_util_1.resolveActivityInstants)(dto.scheduledDate, dto.startTime, dto.endTime, timezone);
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
                priority: dto.priority ?? client_1.PriorityLevel.MEDIUM,
                remindersEnabled: dto.remindersEnabled ?? true,
                reminderMinutes: dto.reminderMinutes ?? [],
                status: client_1.ActivityStatus.PENDING,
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
    async update(userId, timezone, id, dto) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
            include: { plan: { select: { planningType: true } } },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        await this.validateAssociations(userId, existing.plan.planningType, dto.categoryId, dto.goalId);
        const nextDate = dto.scheduledDate ?? existing.scheduledDate;
        const nextStart = dto.startTime !== undefined ? dto.startTime : existing.startTime;
        const nextEnd = dto.endTime !== undefined ? dto.endTime : existing.endTime;
        const scheduleChanged = dto.scheduledDate !== undefined ||
            dto.startTime !== undefined ||
            dto.endTime !== undefined;
        const instants = scheduleChanged
            ? (0, timezone_util_1.resolveActivityInstants)(nextDate, nextStart, nextEnd, timezone)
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
    async reschedule(userId, timezone, id, dto) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (existing.status === client_1.ActivityStatus.COMPLETED ||
            existing.status === client_1.ActivityStatus.CANCELLED) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot reschedule an activity with status ${existing.status}. Reopen it first.`,
            });
        }
        const instants = (0, timezone_util_1.resolveActivityInstants)(dto.scheduledDate, dto.startTime ?? null, dto.endTime ?? null, timezone);
        const nextStatus = existing.status === client_1.ActivityStatus.MISSED
            ? client_1.ActivityStatus.PENDING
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
        await this.remindersService.syncActivityRemindersAndDeadline(id);
        return updated;
    }
    async confirm(userId, id, channel = 'APP') {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (existing.status !== client_1.ActivityStatus.PENDING &&
            existing.status !== client_1.ActivityStatus.CONFIRMED) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot confirm activity in status ${existing.status}.`,
            });
        }
        const now = new Date();
        const [updated] = await this.prisma.$transaction([
            this.prisma.activity.update({
                where: { id },
                data: {
                    status: client_1.ActivityStatus.CONFIRMED,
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
                    entityType: client_1.ConfirmationEntityType.ACTIVITY,
                    activityId: id,
                    channel,
                    confirmedAt: now,
                },
            }),
        ]);
        await this.remindersService.syncActivityRemindersAndDeadline(id);
        return updated;
    }
    async start(userId, id) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (!(0, shared_1.isLegalActivityTransition)(existing.status, client_1.ActivityStatus.IN_PROGRESS)) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot start activity from status ${existing.status}.`,
            });
        }
        const updated = await this.prisma.activity.update({
            where: { id },
            data: {
                status: client_1.ActivityStatus.IN_PROGRESS,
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
    async complete(userId, id) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (!(0, shared_1.isLegalActivityTransition)(existing.status, client_1.ActivityStatus.COMPLETED)) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot complete activity from status ${existing.status}.`,
            });
        }
        const updated = await this.prisma.activity.update({
            where: { id },
            data: {
                status: client_1.ActivityStatus.COMPLETED,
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
    async cancel(userId, id) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (!(0, shared_1.isLegalActivityTransition)(existing.status, client_1.ActivityStatus.CANCELLED)) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot cancel activity from status ${existing.status}.`,
            });
        }
        const updated = await this.prisma.activity.update({
            where: { id },
            data: {
                status: client_1.ActivityStatus.CANCELLED,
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
    async reopen(userId, id) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        if (!(0, shared_1.isLegalActivityTransition)(existing.status, client_1.ActivityStatus.PENDING)) {
            throw new common_1.BadRequestException({
                code: 'INVALID_ACTIVITY_TRANSITION',
                message: `Cannot reopen activity from status ${existing.status}.`,
            });
        }
        const updated = await this.prisma.activity.update({
            where: { id },
            data: {
                status: client_1.ActivityStatus.PENDING,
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
    async remove(userId, id) {
        const existing = await this.prisma.activity.findFirst({
            where: { id, userId },
            select: { id: true, deadlineAt: true },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'ACTIVITY_NOT_FOUND',
                message: 'Activity not found',
            });
        }
        await this.remindersService.cancelRemindersByWhere({ activityId: id });
        await this.remindersService.cancelActivityDeadline(id, existing.deadlineAt);
        await this.prisma.activity.delete({ where: { id } });
        return { deleted: true, id };
    }
};
exports.ActivitiesService = ActivitiesService;
exports.ActivitiesService = ActivitiesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        reminders_service_1.RemindersService])
], ActivitiesService);
//# sourceMappingURL=activities.service.js.map