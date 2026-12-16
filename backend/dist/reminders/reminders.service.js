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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RemindersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemindersService = void 0;
const bullmq_1 = require("@nestjs/bullmq");
const common_1 = require("@nestjs/common");
const shared_1 = require("@myplane/shared");
const client_1 = require("@prisma/client");
const timezone_util_1 = require("../common/utils/timezone.util");
const prisma_service_1 = require("../database/prisma.service");
const reminder_calculator_1 = require("./reminder-calculator");
function toBullJobId(raw) {
    return raw.replace(/:/g, '__');
}
let RemindersService = RemindersService_1 = class RemindersService {
    prisma;
    remindersQueue;
    deadlinesQueue;
    logger = new common_1.Logger(RemindersService_1.name);
    constructor(prisma, remindersQueue, deadlinesQueue) {
        this.prisma = prisma;
        this.remindersQueue = remindersQueue;
        this.deadlinesQueue = deadlinesQueue;
    }
    async safeRemoveJob(queue, jobId) {
        if (!jobId)
            return;
        try {
            const job = await queue.getJob(jobId);
            if (job) {
                await job.remove();
            }
        }
        catch (error) {
            this.logger.warn(`Failed to remove BullMQ job ${jobId}: ${String(error)}`);
        }
    }
    async getUserProfileConfig(userId) {
        return this.prisma.userProfile.findUnique({
            where: { userId },
            select: {
                timezone: true,
                dailyRemindersEnabled: true,
                dailyReminderMinutes: true,
                weeklyRemindersEnabled: true,
                weeklyPrepTime: true,
                weeklyStartTime: true,
                monthlyRemindersEnabled: true,
                monthlyPrepDays: true,
                monthlyPrepTime: true,
                monthlyStartTime: true,
                annualRemindersEnabled: true,
                annualPrepMonths: true,
                annualPrepDays: true,
                annualPrepTime: true,
                annualStartTime: true,
            },
        });
    }
    async isPlanningTypeEnabled(userId, planningType) {
        const pref = await this.prisma.planningTypePreference.findUnique({
            where: { userId_planningType: { userId, planningType } },
            select: { enabled: true },
        });
        return pref?.enabled ?? true;
    }
    async cancelRemindersByWhere(where) {
        const pending = await this.prisma.reminder.findMany({
            where: {
                ...where,
                status: client_1.ReminderStatus.PENDING,
            },
            select: { id: true, bullJobId: true },
        });
        if (pending.length === 0)
            return;
        await this.prisma.reminder.updateMany({
            where: { id: { in: pending.map((r) => r.id) } },
            data: {
                status: client_1.ReminderStatus.CANCELLED,
                cancelledAt: new Date(),
            },
        });
        await Promise.all(pending.map((r) => this.safeRemoveJob(this.remindersQueue, r.bullJobId)));
    }
    async cancelActivityDeadline(activityId, deadlineAt) {
        if (deadlineAt) {
            await this.safeRemoveJob(this.deadlinesQueue, toBullJobId(`deadline__${activityId}__${deadlineAt.getTime()}`));
        }
        try {
            const jobs = await this.deadlinesQueue.getJobs(['delayed', 'waiting']);
            for (const job of jobs) {
                if (job.data?.activityId === activityId && job.id) {
                    await job.remove();
                }
            }
        }
        catch {
        }
    }
    async syncActivityRemindersAndDeadline(activityId) {
        const activity = await this.prisma.activity.findUnique({
            where: { id: activityId },
            include: {
                plan: { select: { id: true, planningType: true } },
            },
        });
        if (!activity)
            return;
        await this.cancelRemindersByWhere({ activityId: activity.id });
        await this.cancelActivityDeadline(activity.id);
        const activeStatuses = [
            client_1.ActivityStatus.PENDING,
            client_1.ActivityStatus.CONFIRMED,
            client_1.ActivityStatus.IN_PROGRESS,
        ];
        if (!activeStatuses.includes(activity.status)) {
            return;
        }
        const deadlineDelay = Math.max(0, activity.deadlineAt.getTime() - Date.now());
        const deadlineJobId = toBullJobId(`deadline__${activity.id}__${activity.deadlineAt.getTime()}`);
        await this.deadlinesQueue.add('evaluate-activity-deadline', {
            activityId: activity.id,
            userId: activity.userId,
            deadlineAtIso: activity.deadlineAt.toISOString(),
        }, {
            jobId: deadlineJobId,
            delay: deadlineDelay,
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: 500,
            removeOnFail: 500,
        });
        if (activity.status !== client_1.ActivityStatus.PENDING) {
            return;
        }
        const typeEnabled = await this.isPlanningTypeEnabled(activity.userId, activity.plan.planningType);
        if (!typeEnabled) {
            return;
        }
        const profile = await this.getUserProfileConfig(activity.userId);
        if (!profile)
            return;
        const slots = (0, reminder_calculator_1.computeDailyActivityReminderSlots)({
            userId: activity.userId,
            activityId: activity.id,
            scheduledDate: activity.scheduledDate,
            startTime: activity.startTime,
            remindersEnabled: activity.remindersEnabled,
            activityReminderMinutes: activity.reminderMinutes,
            profile,
        });
        for (const slot of slots) {
            const bullJobId = toBullJobId(`rem__${slot.dedupeKey}`);
            const existing = await this.prisma.reminder.findUnique({
                where: { dedupeKey: slot.dedupeKey },
            });
            if (existing && existing.status === client_1.ReminderStatus.SENT) {
                continue;
            }
            const reminder = existing
                ? await this.prisma.reminder.update({
                    where: { id: existing.id },
                    data: {
                        planId: activity.planId,
                        activityId: activity.id,
                        scheduledFor: slot.scheduledFor,
                        localWallTime: slot.localWallTime,
                        timezone: slot.timezone,
                        status: client_1.ReminderStatus.PENDING,
                        cancelledAt: null,
                        bullJobId,
                    },
                })
                : await this.prisma.reminder.create({
                    data: {
                        userId: activity.userId,
                        kind: slot.kind,
                        planningType: activity.plan.planningType,
                        periodKey: slot.periodKey,
                        planId: activity.planId,
                        activityId: activity.id,
                        offsetLabel: slot.offsetLabel,
                        scheduledFor: slot.scheduledFor,
                        localWallTime: slot.localWallTime,
                        timezone: slot.timezone,
                        status: client_1.ReminderStatus.PENDING,
                        dedupeKey: slot.dedupeKey,
                        bullJobId,
                    },
                });
            const delay = Math.max(0, slot.scheduledFor.getTime() - Date.now());
            await this.remindersQueue.add('send-reminder', { reminderId: reminder.id, userId: activity.userId }, {
                jobId: bullJobId,
                delay,
                attempts: 4,
                backoff: { type: 'exponential', delay: 10000 },
                removeOnComplete: 500,
                removeOnFail: 500,
            });
        }
    }
    async syncPeriodRemindersForUserPeriod(userId, planningType, periodKey) {
        if (planningType === client_1.PlanningType.DAILY) {
            return;
        }
        const enabled = await this.isPlanningTypeEnabled(userId, planningType);
        const matchingPlans = await this.prisma.plan.findMany({
            where: { userId, planningType, periodKey },
            orderBy: { createdAt: 'asc' },
            select: { id: true },
        });
        if (!enabled || matchingPlans.length === 0) {
            await this.cancelRemindersByWhere({ userId, planningType, periodKey });
            return;
        }
        const profile = await this.getUserProfileConfig(userId);
        if (!profile)
            return;
        const canonicalPlanId = matchingPlans[0].id;
        const slots = (0, reminder_calculator_1.computePeriodReminderSlots)({
            userId,
            planningType,
            periodKey,
            profile,
        });
        const desiredKeys = new Set(slots.map((s) => s.dedupeKey));
        const existingPending = await this.prisma.reminder.findMany({
            where: {
                userId,
                planningType,
                periodKey,
                status: client_1.ReminderStatus.PENDING,
            },
            select: { id: true, dedupeKey: true, bullJobId: true },
        });
        for (const rem of existingPending) {
            if (!desiredKeys.has(rem.dedupeKey)) {
                await this.prisma.reminder.update({
                    where: { id: rem.id },
                    data: { status: client_1.ReminderStatus.CANCELLED, cancelledAt: new Date() },
                });
                await this.safeRemoveJob(this.remindersQueue, rem.bullJobId);
            }
        }
        for (const slot of slots) {
            const existing = await this.prisma.reminder.findUnique({
                where: { dedupeKey: slot.dedupeKey },
            });
            if (existing && existing.status === client_1.ReminderStatus.SENT) {
                continue;
            }
            const bullJobId = toBullJobId(`rem__${slot.dedupeKey}__${slot.scheduledFor.getTime()}`);
            if (existing?.bullJobId && existing.bullJobId !== bullJobId) {
                await this.safeRemoveJob(this.remindersQueue, existing.bullJobId);
            }
            const reminder = existing
                ? await this.prisma.reminder.update({
                    where: { id: existing.id },
                    data: {
                        planId: canonicalPlanId,
                        scheduledFor: slot.scheduledFor,
                        localWallTime: slot.localWallTime,
                        timezone: slot.timezone,
                        status: client_1.ReminderStatus.PENDING,
                        cancelledAt: null,
                        bullJobId,
                    },
                })
                : await this.prisma.reminder.create({
                    data: {
                        userId,
                        kind: slot.kind,
                        planningType: slot.planningType,
                        periodKey: slot.periodKey,
                        planId: canonicalPlanId,
                        offsetLabel: slot.offsetLabel,
                        scheduledFor: slot.scheduledFor,
                        localWallTime: slot.localWallTime,
                        timezone: slot.timezone,
                        status: client_1.ReminderStatus.PENDING,
                        dedupeKey: slot.dedupeKey,
                        bullJobId,
                    },
                });
            const delay = Math.max(0, slot.scheduledFor.getTime() - Date.now());
            await this.remindersQueue.add('send-reminder', { reminderId: reminder.id, userId }, {
                jobId: bullJobId,
                delay,
                attempts: 4,
                backoff: { type: 'exponential', delay: 10000 },
                removeOnComplete: 500,
                removeOnFail: 500,
            });
        }
    }
    async pausePlanningTypeReminders(userId, planningType) {
        await this.cancelRemindersByWhere({ userId, planningType });
    }
    async resumePlanningTypeReminders(userId, planningType) {
        if (planningType === client_1.PlanningType.DAILY) {
            const activities = await this.prisma.activity.findMany({
                where: {
                    userId,
                    status: {
                        in: [
                            client_1.ActivityStatus.PENDING,
                            client_1.ActivityStatus.CONFIRMED,
                            client_1.ActivityStatus.IN_PROGRESS,
                        ],
                    },
                    plan: { planningType: client_1.PlanningType.DAILY },
                },
                select: { id: true },
            });
            for (const act of activities) {
                await this.syncActivityRemindersAndDeadline(act.id);
            }
            return;
        }
        const plans = await this.prisma.plan.findMany({
            where: { userId, planningType },
            select: { periodKey: true },
            distinct: ['periodKey'],
        });
        for (const p of plans) {
            await this.syncPeriodRemindersForUserPeriod(userId, planningType, p.periodKey);
        }
    }
    async recalculateForUser(userId, newTimezone) {
        const profile = await this.getUserProfileConfig(userId);
        if (!profile)
            return;
        const tz = newTimezone ?? profile.timezone;
        const activeActivities = await this.prisma.activity.findMany({
            where: {
                userId,
                status: {
                    in: [
                        client_1.ActivityStatus.PENDING,
                        client_1.ActivityStatus.CONFIRMED,
                        client_1.ActivityStatus.IN_PROGRESS,
                    ],
                },
            },
            select: {
                id: true,
                scheduledDate: true,
                startTime: true,
                endTime: true,
            },
        });
        for (const act of activeActivities) {
            const instants = (0, timezone_util_1.resolveActivityInstants)(act.scheduledDate, act.startTime, act.endTime, tz);
            await this.prisma.activity.update({
                where: { id: act.id },
                data: {
                    startAt: instants.startAt,
                    endAt: instants.endAt,
                    deadlineAt: instants.deadlineAt,
                },
            });
            await this.syncActivityRemindersAndDeadline(act.id);
        }
        const enabledTypes = await this.prisma.planningTypePreference.findMany({
            where: { userId, enabled: true },
            select: { planningType: true },
        });
        const enabledSet = new Set(enabledTypes.map((t) => t.planningType));
        for (const pt of [
            client_1.PlanningType.WEEKLY,
            client_1.PlanningType.MONTHLY,
            client_1.PlanningType.ANNUAL,
        ]) {
            if (!enabledSet.has(pt))
                continue;
            const distinctPeriods = await this.prisma.plan.findMany({
                where: { userId, planningType: pt },
                select: { periodKey: true },
                distinct: ['periodKey'],
            });
            for (const item of distinctPeriods) {
                await this.syncPeriodRemindersForUserPeriod(userId, pt, item.periodKey);
            }
        }
    }
    async listUserReminders(userId, status, limit = 50) {
        return this.prisma.reminder.findMany({
            where: {
                userId,
                ...(status ? { status } : {}),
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
                activity: {
                    select: {
                        id: true,
                        title: true,
                        scheduledDate: true,
                        startTime: true,
                        status: true,
                    },
                },
            },
            orderBy: [{ scheduledFor: 'asc' }],
            take: Math.min(Math.max(limit, 1), 100),
        });
    }
};
exports.RemindersService = RemindersService;
exports.RemindersService = RemindersService = RemindersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, bullmq_1.InjectQueue)(shared_1.BULLMQ_QUEUES.REMINDERS)),
    __param(2, (0, bullmq_1.InjectQueue)(shared_1.BULLMQ_QUEUES.ACTIVITY_DEADLINES)),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, Function, Function])
], RemindersService);
//# sourceMappingURL=reminders.service.js.map