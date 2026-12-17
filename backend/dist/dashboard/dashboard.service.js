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
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const luxon_1 = require("luxon");
const prisma_service_1 = require("../database/prisma.service");
const progress_service_1 = require("../progress/progress.service");
let DashboardService = class DashboardService {
    prisma;
    progressService;
    constructor(prisma, progressService) {
        this.prisma = prisma;
        this.progressService = progressService;
    }
    async getOverview(userId, timezone) {
        const nowDt = luxon_1.DateTime.now().setZone(timezone);
        const todayStr = nowDt.toFormat('yyyy-MM-dd');
        const upcomingLimitStr = nowDt.plus({ days: 7 }).toFormat('yyyy-MM-dd');
        const now = new Date();
        const enabledPrefs = await this.prisma.planningTypePreference.findMany({
            where: { userId, enabled: true },
            orderBy: { planningType: 'asc' },
        });
        const enabledTypes = enabledPrefs.map((p) => p.planningType);
        const activityInclude = {
            plan: {
                select: { id: true, title: true, planningType: true, periodKey: true },
            },
            category: true,
            goal: { select: { id: true, title: true } },
        };
        const [todayActivities, upcomingActivities, overdueActivities, pendingConfirmationsActivities, pendingConfirmationsPlans, upcomingReminders, completedActivities, unreadNotificationsCount, progress,] = await Promise.all([
            this.prisma.activity.findMany({
                where: {
                    userId,
                    scheduledDate: todayStr,
                    plan: { planningType: { in: enabledTypes } },
                },
                include: activityInclude,
                orderBy: [{ startTime: 'asc' }, { createdAt: 'asc' }],
            }),
            this.prisma.activity.findMany({
                where: {
                    userId,
                    scheduledDate: { gt: todayStr, lte: upcomingLimitStr },
                    status: {
                        in: [
                            client_1.ActivityStatus.PENDING,
                            client_1.ActivityStatus.CONFIRMED,
                            client_1.ActivityStatus.IN_PROGRESS,
                        ],
                    },
                    plan: { planningType: { in: enabledTypes } },
                },
                include: activityInclude,
                orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
                take: 15,
            }),
            this.prisma.activity.findMany({
                where: {
                    userId,
                    plan: { planningType: { in: enabledTypes } },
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
                            deadlineAt: { lt: now },
                        },
                    ],
                },
                include: activityInclude,
                orderBy: { deadlineAt: 'desc' },
                take: 15,
            }),
            this.prisma.activity.findMany({
                where: {
                    userId,
                    status: client_1.ActivityStatus.PENDING,
                    plan: { planningType: { in: enabledTypes } },
                },
                include: activityInclude,
                orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
                take: 15,
            }),
            this.prisma.plan.findMany({
                where: {
                    userId,
                    confirmedAt: null,
                    planningType: { in: enabledTypes },
                    periodEnd: { gte: now },
                },
                select: {
                    id: true,
                    title: true,
                    planningType: true,
                    periodKey: true,
                    periodStart: true,
                    periodEnd: true,
                },
                orderBy: { periodStart: 'asc' },
                take: 10,
            }),
            this.prisma.reminder.findMany({
                where: {
                    userId,
                    status: client_1.ReminderStatus.PENDING,
                    planningType: { in: enabledTypes },
                    scheduledFor: { gte: now },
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
                        },
                    },
                },
                orderBy: { scheduledFor: 'asc' },
                take: 15,
            }),
            this.prisma.activity.findMany({
                where: {
                    userId,
                    status: client_1.ActivityStatus.COMPLETED,
                    plan: { planningType: { in: enabledTypes } },
                },
                include: activityInclude,
                orderBy: { completedAt: 'desc' },
                take: 10,
            }),
            this.prisma.notification.count({
                where: { userId, readAt: null },
            }),
            this.progressService.getSummary(userId, timezone),
        ]);
        return {
            today: todayStr,
            timezone,
            enabledPlanningTypes: enabledTypes,
            unreadNotificationsCount,
            todayActivities,
            upcomingActivities,
            overdueActivities,
            pendingConfirmations: {
                activities: pendingConfirmationsActivities,
                plans: pendingConfirmationsPlans,
            },
            upcomingReminders,
            completedActivities,
            progress,
        };
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        progress_service_1.ProgressService])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map