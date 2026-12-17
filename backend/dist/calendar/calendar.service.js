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
exports.CalendarService = void 0;
const common_1 = require("@nestjs/common");
const luxon_1 = require("luxon");
const timezone_util_1 = require("../common/utils/timezone.util");
const prisma_service_1 = require("../database/prisma.service");
let CalendarService = class CalendarService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getCalendarData(userId, timezone, view, anchorDateStr) {
        (0, timezone_util_1.assertValidIanaTimezone)(timezone);
        const anchor = anchorDateStr
            ? luxon_1.DateTime.fromISO(anchorDateStr, { zone: timezone })
            : luxon_1.DateTime.now().setZone(timezone);
        if (!anchor.isValid) {
            throw new common_1.BadRequestException({
                code: 'INVALID_DATE_FORMAT',
                message: 'Invalid calendar anchor date',
            });
        }
        let rangeStart;
        let rangeEnd;
        switch (view) {
            case 'daily':
                rangeStart = anchor.startOf('day');
                rangeEnd = anchor.endOf('day');
                break;
            case 'weekly':
                rangeStart = anchor.set({ weekday: 1 }).startOf('day');
                rangeEnd = rangeStart.plus({ days: 6 }).endOf('day');
                break;
            case 'monthly':
                rangeStart = anchor.startOf('month');
                rangeEnd = anchor.endOf('month');
                break;
            case 'annual':
                rangeStart = anchor.startOf('year');
                rangeEnd = anchor.endOf('year');
                break;
        }
        const enabledPrefs = await this.prisma.planningTypePreference.findMany({
            where: { userId, enabled: true },
            select: { planningType: true },
        });
        const enabledTypes = enabledPrefs.map((p) => p.planningType);
        const dateFrom = rangeStart.toFormat('yyyy-MM-dd');
        const dateTo = rangeEnd.toFormat('yyyy-MM-dd');
        const [plans, activities] = await Promise.all([
            this.prisma.plan.findMany({
                where: {
                    userId,
                    planningType: { in: enabledTypes },
                    periodStart: { lte: rangeEnd.toJSDate() },
                    periodEnd: { gte: rangeStart.toJSDate() },
                },
                include: {
                    _count: { select: { activities: true, goals: true } },
                },
                orderBy: [{ periodStart: 'asc' }, { createdAt: 'asc' }],
            }),
            this.prisma.activity.findMany({
                where: {
                    userId,
                    scheduledDate: { gte: dateFrom, lte: dateTo },
                    plan: { planningType: { in: enabledTypes } },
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
                },
                orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
            }),
        ]);
        return {
            view,
            timezone,
            anchorDate: anchor.toFormat('yyyy-MM-dd'),
            dateFrom,
            dateTo,
            enabledPlanningTypes: enabledTypes,
            plans,
            activities,
        };
    }
};
exports.CalendarService = CalendarService;
exports.CalendarService = CalendarService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CalendarService);
//# sourceMappingURL=calendar.service.js.map