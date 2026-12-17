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
exports.PlansService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const timezone_util_1 = require("../common/utils/timezone.util");
const prisma_service_1 = require("../database/prisma.service");
const reminders_service_1 = require("../reminders/reminders.service");
let PlansService = class PlansService {
    prisma;
    remindersService;
    constructor(prisma, remindersService) {
        this.prisma = prisma;
        this.remindersService = remindersService;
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
    async getById(userId, id) {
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
            throw new common_1.NotFoundException({
                code: 'PLAN_NOT_FOUND',
                message: 'Plan not found',
            });
        }
        return plan;
    }
    async create(userId, timezone, dto) {
        const pref = await this.prisma.planningTypePreference.findUnique({
            where: {
                userId_planningType: { userId, planningType: dto.planningType },
            },
            select: { enabled: true },
        });
        if (pref && !pref.enabled) {
            throw new common_1.BadRequestException({
                code: 'PLANNING_TYPE_DISABLED',
                message: `Planning type ${dto.planningType} is currently disabled. Enable it in settings before creating new plans of this type.`,
            });
        }
        const bounds = (0, timezone_util_1.computePeriodBounds)(dto.planningType, dto.periodKey, timezone);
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
        await this.remindersService.syncPeriodRemindersForUserPeriod(userId, plan.planningType, plan.periodKey);
        return plan;
    }
    async update(userId, timezone, id, dto) {
        const existing = await this.prisma.plan.findFirst({
            where: { id, userId },
        });
        if (!existing) {
            throw new common_1.NotFoundException({
                code: 'PLAN_NOT_FOUND',
                message: 'Plan not found',
            });
        }
        const bounds = dto.periodKey
            ? (0, timezone_util_1.computePeriodBounds)(existing.planningType, dto.periodKey, timezone)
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
            await this.remindersService.syncPeriodRemindersForUserPeriod(userId, existing.planningType, existing.periodKey);
            await this.remindersService.syncPeriodRemindersForUserPeriod(userId, updated.planningType, updated.periodKey);
        }
        return this.getById(userId, id);
    }
    async confirm(userId, id, channel = 'APP') {
        const plan = await this.prisma.plan.findFirst({
            where: { id, userId },
        });
        if (!plan) {
            throw new common_1.NotFoundException({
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
                    entityType: client_1.ConfirmationEntityType.PLAN,
                    planId: id,
                    channel,
                    confirmedAt: now,
                },
            }),
        ]);
        return updated;
    }
    async remove(userId, id) {
        const plan = await this.prisma.plan.findFirst({
            where: { id, userId },
            include: {
                activities: { select: { id: true, deadlineAt: true } },
            },
        });
        if (!plan) {
            throw new common_1.NotFoundException({
                code: 'PLAN_NOT_FOUND',
                message: 'Plan not found',
            });
        }
        await this.remindersService.cancelRemindersByWhere({ planId: id });
        for (const act of plan.activities) {
            await this.remindersService.cancelRemindersByWhere({
                activityId: act.id,
            });
            await this.remindersService.cancelActivityDeadline(act.id, act.deadlineAt);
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
        await this.remindersService.syncPeriodRemindersForUserPeriod(userId, plan.planningType, plan.periodKey);
        return { deleted: true, id };
    }
};
exports.PlansService = PlansService;
exports.PlansService = PlansService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        reminders_service_1.RemindersService])
], PlansService);
//# sourceMappingURL=plans.service.js.map